import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Map, { Marker, NavigationControl, Source, Layer } from 'react-map-gl/maplibre'
import type { MapRef } from 'react-map-gl/maplibre'
import type { ViewState } from 'react-map-gl/maplibre'
import { motion } from 'motion/react'
import 'maplibre-gl/dist/maplibre-gl.css'
import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Gift,
  MapPin,
  Pause,
  Play,
  Snowflake,
  Volume2,
  VolumeX,
} from 'lucide-react'
import countries from 'world-countries'
import { getTimezonesForCountry } from 'countries-and-timezones'
import { feature } from 'topojson-client'
import worldCountries from 'world-atlas/countries-110m.json'
import type { Topology, GeometryCollection } from 'topojson-specification'
import './App.css'

type Stop = {
  city: string
  country: string
  countryCode: string
  continent: 'América' | 'Europa' | 'Asia' | 'África' | 'Oceanía'
  lat: number
  lon: number
  time: string
  timezone: string
  utcArrival: number
  wave: string
  weather: string
  temperature: string
  gifts: string
}

const continentMap: Record<string, Stop['continent'] | null> = {
  Americas: 'América',
  Europe: 'Europa',
  Asia: 'Asia',
  Africa: 'África',
  Oceania: 'Oceanía',
}

const worldTopology = worldCountries as unknown as Topology<{ countries: GeometryCollection }>
const countryBoundaries = feature(worldTopology, worldTopology.objects.countries)

const utcFromLocalMidnight = (timezone: string, date: Date) => {
  const wantedYear = date.getUTCFullYear()
  const wantedMonth = date.getUTCMonth()
  const wantedDay = date.getUTCDate()
  let guess = Date.UTC(wantedYear, wantedMonth, wantedDay, 0, 0, 0)

  for (let iteration = 0; iteration < 3; iteration += 1) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(guess))

    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
    const representedAsUtc = Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute),
      Number(values.second),
    )
    const wantedAsUtc = Date.UTC(wantedYear, wantedMonth, wantedDay, 0, 0, 0)
    guess += wantedAsUtc - representedAsUtc
  }

  return guess
}

const countrySymbols: Record<string, string> = {
  AD: '⛪', AE: '🕌', AF: '🏔️', AG: '⛵', AL: '🦅', AM: '⛪', AO: '🦁',
  AR: '🧉', AU: '🦘', AT: '🎻', AZ: '🧿', BA: '🌉', BB: '🏏', BD: '🐅',
  BE: '🍫', BF: '🐎', BG: '🌹', BH: '🏝️', BI: '🥁', BJ: '🦁', BN: '🕌',
  BO: '🦙', BR: '🎭', BS: '🌊', BT: '🐉', BW: '🦓', BY: '🧺', BZ: '🦋',
  CA: '🍁', CD: '🦍', CF: '🌳', CG: '🌿', CH: '🏔️', CI: '🧪', CL: '🗿',
  CM: '🦍', CN: '🏮', CO: '☕', CR: '🌋', CU: '🎺', CV: '⛵', CY: '🕊️',
  CZ: '🏰', DE: '🏰', DJ: '🌊', DK: '🏰', DM: '🌺', DO: '⚾', DZ: '🏜️',
  EC: '🌋', EE: '🏰', EG: '🐪', ER: '🫒', ES: '💃', ET: '☕', FI: '🎅',
  FJ: '🌴', FR: '🗼', GA: '🦍', GB: '👑',   GD: '🌰', GE: '🍇', GH: '🥁', FM: '🌊',
  GM: '🐊', GN: '🥁', GQ: '🌴', GR: '🏛️', GT: '🌋', GW: '🌴', GY: '💧',
  HN: '🦎', HR: '🌊', HT: '🏰', HU: '🌉', ID: '🏝️', IE: '☘️', IL: '🕍',
  IN: '🪷', IQ: '🌴', IR: '🌹', IS: '❄️', IT: '🍝', JM: '🎵', JO: '🏜️',
  JP: '⛩️', KE: '🦒', KG: '🏔️', KH: '🏛️', KI: '🌴', KM: '🌺', KN: '🏝️',
  KP: '⭐', KR: '🏯', KW: '🦅', KZ: '🦅', LA: '🐘', LB: '🌲', LC: '🌴',
  LI: '🏰', LK: '🦁', LR: '🌴', LS: '🏔️', LT: '🏰', LU: '🏰', LV: '🎄',
  LY: '🐎', MA: '🕌', MC: '🎰', MD: '🍇', ME: '🏔️', MG: '🦎', MH: '🌊',
  MK: '🏛️', ML: '🎶', MM: '🪷', MN: '🐎', MR: '🐪', MT: '🏰', MU: '🦤',
  MV: '🏝️', MW: '🐟', MX: '🌮', MY: '🌴', MZ: '🐚', NA: '🦏', NE: '🐪',
  NG: '🦅', NI: '🌋', NL: '🌷', NO: '⛵', NP: '🏔️', NR: '🌴', NZ: '🥝',
  OM: '🦅', PA: '🐆', PE: '🦙', PG: '🦜', PH: '🐚', PK: '🕌', PL: '🦅',
  PT: '🐓', PW: '🌴', PY: '🧉', QA: '🐎', RO: '🏰', RS: '🏛️', RU: '🏰',
  RW: '⛰️', SA: '🕌', SB: '🌴', SC: '🐢', SD: '🐫', SE: '🌲', SG: '🦁',
  SI: '🏔️', SK: '🏰', SL: '🦍', SM: '🏰', SN: '🌴', SO: '🐪', SR: '🌿',
  SS: '🦒', ST: '🌴', SV: '🌋', SY: '🏛️', SZ: '🦁', TD: '🐪', TG: '🌴',
  TH: '🐘', TJ: '🏔️', TL: '🌺', TM: '🐎', TN: '🌴', TO: '🐋', TR: '🧿',
  TT: '🎺', TV: '🌴', TZ: '🦒', UA: '🌻', UG: '🦓', US: '🗽', UY: '🥩',
  UZ: '🏜️', VA: '⛪', VC: '🌴', VE: '🎶', VN: '🐉', VU: '🌋', WS: '🌴',
  YE: '🐪', ZA: '🦁', ZM: '🦅', ZW: '🦁',
}
const stops: Stop[] = countries
  .filter((country) => country.independent && country.capital.length > 0)
  .map((country) => {
    const continent = continentMap[country.region] ?? null
    if (!continent) return null

    const capitalName = country.capital[0]
    const timezone: string = getTimezonesForCountry(country.cca2)?.[0]?.name
      ?? 'UTC'
    const lat = country.latlng[0]
    const lon = country.latlng[1]
    const utcArrival = utcFromLocalMidnight(timezone, new Date(Date.UTC(2026, 11, 24)))
    const arrivalDate = new Date(utcArrival)

    return {
      city: capitalName,
      country: country.name.common,
      countryCode: country.cca2,
      continent,
      lat,
      lon,
      time: '12:00 AM',
      timezone,
      utcArrival,
      wave: arrivalDate.toISOString().slice(11, 16),
      weather: 'Christmas Eve',
      temperature: '—',
      gifts: `${country.area < 100000 ? '1.2' : country.area < 1000000 ? '8.4' : '21.6'}M`,
    }
  })
  .filter((stop): stop is Stop => stop !== null)
  .sort((first, second) => first.utcArrival - second.utcArrival)

function App() {
  const [progress, setProgress] = useState(54)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [muted, setMuted] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [continent, setContinent] = useState<'Todos' | Stop['continent']>('Todos')
  const [viewState, setViewState] = useState<ViewState>({
    longitude: 10,
    latitude: 18,
    zoom: 1.35,
    bearing: 0,
    pitch: 18,
    padding: { top: 0, bottom: 0, left: 0, right: 0 },
  })
  const mapRef = useRef<MapRef>(null)

  const continents: Array<'Todos' | Stop['continent']> = ['Todos', 'América', 'Europa', 'Asia', 'África', 'Oceanía']
  const filteredStops = useMemo(
    () => continent === 'Todos' ? stops : stops.filter((stop) => stop.continent === continent),
    [continent],
  )

  useEffect(() => {
    const bounds: Record<Exclude<typeof continent, 'Todos'>, [[number, number], [number, number]]> = {
      América: [[-170, -56], [-32, 72]],
      Europa: [[-25, 34], [45, 72]],
      Asia: [[25, -10], [180, 78]],
      África: [[-20, -35], [52, 38]],
      Oceanía: [[105, -48], [180, 12]],
    }

    if (continent === 'Todos') {
      mapRef.current?.flyTo({
        center: [10, 18],
        zoom: 1.35,
        pitch: 18,
        duration: 900,
      })
      return
    }

    mapRef.current?.fitBounds(bounds[continent], {
      padding: { top: 90, bottom: 110, left: 70, right: 70 },
      maxZoom: continent === 'Europa' ? 3.4 : 2.8,
      duration: 900,
    })
  }, [continent])

  useEffect(() => {
    const clock = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(clock)
  }, [])

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setProgress((value) => (value >= 100 ? 0 : Math.min(100, value + 0.08 * speed)))
    }, 100)
    return () => window.clearInterval(timer)
  }, [playing, speed])

  const routePosition = useMemo(() => {
    const scaled = (progress / 100) * (stops.length - 1)
    const index = Math.max(0, Math.min(stops.length - 2, Math.floor(scaled)))
    const fraction = scaled - index
    const from = stops[index]
    const to = stops[index + 1] ?? from
    const lat = from.lat + (to.lat - from.lat) * fraction
    const lon = from.lon + (to.lon - from.lon) * fraction
    const currentStop = stops[Math.min(stops.length - 1, Math.round(scaled))]
    return {
      longitude: lon,
      latitude: lat,
      currentStop,
      index: Math.round(scaled),
    }
  }, [progress])

  const globalRoute = useMemo(() => ({
    type: 'Feature' as const,
    properties: {},
    geometry: {
      type: 'LineString' as const,
      coordinates: filteredStops.map((stop) => [stop.lon, stop.lat]),
    },
  }), [filteredStops])

  const activeDistance = stops[Math.min(stops.length - 1, routePosition.index)]
  const delivered = Math.round(progress * 725000)
  const christmasCountdown = useMemo(() => {
    const year = now.getUTCFullYear()
    let target = utcFromLocalMidnight(
      activeDistance.timezone,
      new Date(Date.UTC(year, 11, 25)),
    )
    if (target <= now.getTime()) {
      target = utcFromLocalMidnight(
        activeDistance.timezone,
        new Date(Date.UTC(year + 1, 11, 25)),
      )
    }

    const remaining = Math.max(0, target - now.getTime())
    const totalSeconds = Math.floor(remaining / 1000)
    const days = Math.floor(totalSeconds / 86400)
    const hours = Math.floor((totalSeconds % 86400) / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60
    return {
      days,
      hours,
      minutes,
      seconds,
      targetYear: new Date(target).getUTCFullYear(),
    }
  }, [now, activeDistance.timezone])
  const hours = String(23 - now.getHours()).padStart(2, '0')
  const minutes = String(59 - now.getMinutes()).padStart(2, '0')
  const seconds = String(59 - now.getSeconds()).padStart(2, '0')

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><Snowflake size={18} /></div>
          <div>
            <span className="brand-name">Santa Tracker</span>
            <span className="brand-live">
              <i /> LIVE JOURNEY
              <b className="build-tag">BUILD CHECK · 531FF81</b>
            </span>
          </div>
        </div>
        <div className="countdown" aria-label="Countdown until Christmas">
          <span>NORTH POLE</span>
          <strong>{hours}:{minutes}:{seconds}</strong>
          <small>UTC {now.toISOString().slice(11, 19)}</small>
        </div>
        <button className="icon-button" onClick={() => setMuted((value) => !value)} aria-label={muted ? 'Activar sonido' : 'Silenciar'}>
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </header>

      <section className="content">
        <aside className="route-panel">
          <div className="panel-heading">
            <span>Ruta de esta noche</span>
            <b>{filteredStops.length} paradas</b>
          </div>
          <div className="continent-filter" aria-label="Filtrar por continente">
            {continents.map((item) => (
              <button
                key={item}
                className={continent === item ? 'active' : ''}
                onClick={() => {
                  setContinent(item)
                  setPlaying(true)
                }}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="stop-list">
            {filteredStops.map((stop, index) => (
              <button
                className={`stop-row ${stop.city === activeDistance.city ? 'active' : ''} ${stops.findIndex((item) => item.city === stop.city) < routePosition.index ? 'visited' : ''}`}
                key={stop.city}
                onClick={() => {
                  const globalIndex = stops.findIndex((item) => item.city === stop.city && item.country === stop.country)
                  setProgress((globalIndex / Math.max(1, stops.length - 1)) * 100)
                  setPlaying(false)
                }}
              >
                <span className="stop-index">{index < routePosition.index ? '✓' : String(index + 1).padStart(2, '0')}</span>
                <span className="stop-copy">
                  <b>{stop.city}</b>
                  <small>{stop.country}</small>
                </span>
                <span className="stop-time">{stop.time}<small>{stop.wave} UTC</small></span>
              </button>
            ))}
          </div>
        </aside>

        <section className="map-stage">
          <div className="map-toolbar">
            <div className="live-pill"><i /> SIMULATION LIVE</div>
            <div className="map-stat">
              <span>Gifts delivered</span>
              <strong>{delivered.toLocaleString()}</strong>
            </div>
          </div>

          <Map
            ref={mapRef}
            {...viewState}
            onMove={(event) => setViewState(event.viewState)}
            mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
            style={{ width: '100%', height: '100%' }}
            minZoom={1}
            maxZoom={8}
            attributionControl={false}
          >
            <Source id="country-boundaries" type="geojson" data={countryBoundaries}>
              <Layer
                id="country-fills"
                type="fill"
                paint={{
                  'fill-color': '#10282b',
                  'fill-opacity': 0.34,
                }}
              />
              <Layer
                id="country-outline"
                type="line"
                paint={{
                  'line-color': '#d6efea',
                  'line-width': [
                    'interpolate',
                    ['linear'],
                    ['zoom'],
                    1, 0.9,
                    4, 1.6,
                    7, 2.4,
                  ],
                  'line-opacity': 0.92,
                }}
              />
              <Layer
                id="country-outline-glow"
                type="line"
                paint={{
                  'line-color': '#76d4c4',
                  'line-width': 2.2,
                  'line-opacity': 0.08,
                  'line-blur': 1.8,
                }}
              />
            </Source>
            <Source id="global-route" type="geojson" data={globalRoute}>
              <Layer
                id="route-glow"
                type="line"
                paint={{ 'line-color': '#7ddfd0', 'line-width': 7, 'line-opacity': 0.12, 'line-blur': 4 }}
              />
              <Layer
                id="route-line"
                type="line"
                paint={{ 'line-color': '#96eee0', 'line-width': 1.5, 'line-opacity': 0.9, 'line-dasharray': [2, 2] }}
              />
            </Source>

            {stops.map((stop) => {
              const globalIndex = stops.findIndex((item) => item.city === stop.city && item.country === stop.country)
              const isSelected = continent === 'Todos' || stop.continent === continent
              const isVisited = globalIndex <= routePosition.index
              return (
                <Marker
                  key={`${stop.country}-${stop.city}`}
                  longitude={stop.lon}
                  latitude={stop.lat}
                  anchor="center"
                >
                  <button
                    className={`map-stop ${isVisited ? 'visited' : ''} ${isSelected ? 'selected' : 'dimmed'} ${stop.city === activeDistance.city ? 'active' : ''}`}
                    onClick={(event) => {
                      event.stopPropagation()
                      setProgress((globalIndex / Math.max(1, stops.length - 1)) * 100)
                      setPlaying(false)
                    }}
                    aria-label={`${stop.city}, ${stop.country}`}
                  >
                    <span className="flag-shell">
                      <img
                        src={`/flags/${stop.countryCode}.svg`}
                        alt=""
                        className="country-flag"
                        loading="lazy"
                        draggable={false}
                      />
                    </span>
                  </button>
                </Marker>
              )
            })}

            <Marker longitude={routePosition.longitude} latitude={routePosition.latitude} anchor="center">
              <motion.div
                className="santa-marker"
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              >
                <img src="/santa-sleigh.svg" alt="Trineo de Santa" draggable={false} />
              </motion.div>
            </Marker>

            <NavigationControl position="bottom-right" showCompass={false} />
          </Map>

          <article className="location-card">
            <div className="location-icon"><MapPin size={18} /></div>
            <div className="location-copy">
              <small>Santa is currently in</small>
              <h2>{activeDistance.city}</h2>
              <p>{activeDistance.country} · {activeDistance.time} · {activeDistance.timezone}</p>
            </div>
            <div className="weather">
              <Snowflake size={16} />
              <div>
                <b>{activeDistance.temperature}</b>
                <small>{activeDistance.weather}</small>
              </div>
            </div>
          </article>

          <div className="journey-controls">
            <button className="round-control" onClick={() => setProgress((value) => Math.max(0, value - 5))} aria-label="Parada anterior">
              <ChevronLeft size={20} />
            </button>
            <button className="play-control" onClick={() => setPlaying((value) => !value)} aria-label={playing ? 'Pausar recorrido' : 'Reanudar recorrido'}>
              {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            </button>
            <button className="round-control" onClick={() => setProgress((value) => Math.min(100, value + 5))} aria-label="Siguiente parada">
              <ChevronRight size={20} />
            </button>
            <div className="speed-control">
              {[1, 2, 4].map((value) => (
                <button key={value} className={speed === value ? 'active' : ''} onClick={() => setSpeed(value)}>{value}×</button>
              ))}
            </div>
          </div>
        </section>

        <aside className="stats-panel">
          <div className="stat-card featured">
            <div className="stat-icon"><Gift size={20} /></div>
            <span>Gifts delivered</span>
            <strong>{activeDistance.gifts}</strong>
            <small>in this region</small>
          </div>
          <div className="stat-card">
            <span>Journey progress</span>
            <div className="progress-ring" style={{ '--progress': `${progress * 3.6}deg` } as CSSProperties}>
              <b>{Math.round(progress)}%</b>
            </div>
          </div>
          <div className="stat-card route-distance">
            <span>Route distance</span>
            <strong>{Math.round(progress * 485).toLocaleString()}</strong>
            <small>of 48,500 km</small>
          </div>
          <motion.div
            className="stat-card country-countdown"
            key={activeDistance.countryCode}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <div className="countdown-symbol" aria-label={`Símbolo típico de ${activeDistance.country}`}>
              {countrySymbols[activeDistance.countryCode] ? (
                <span aria-hidden="true">{countrySymbols[activeDistance.countryCode]}</span>
              ) : (
                <img
                  src={`/flags/${activeDistance.countryCode}.svg`}
                  alt={`Bandera de ${activeDistance.country}`}
                  loading="eager"
                  draggable={false}
                />
              )}
            </div>
            <span><Clock3 size={10} /> 25 DEC {christmasCountdown.targetYear}</span>
            <strong>
              {christmasCountdown.days}<small>d</small>
              {' '}{String(christmasCountdown.hours).padStart(2, '0')}<small>h</small>
              {' '}{String(christmasCountdown.minutes).padStart(2, '0')}<small>m</small>
            </strong>
            <small>{christmasCountdown.seconds.toString().padStart(2, '0')} segundos · hora local</small>
          </motion.div>
        </aside>
      </section>
    </main>
  )
}

export default App
