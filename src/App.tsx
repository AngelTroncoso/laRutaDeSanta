import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Map, { Marker, NavigationControl, Source, Layer } from 'react-map-gl/maplibre'
import type { MapRef, MapLayerMouseEvent } from 'react-map-gl/maplibre'
import type { ViewState } from 'react-map-gl/maplibre'
import { motion, AnimatePresence } from 'motion/react'
import 'maplibre-gl/dist/maplibre-gl.css'
import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  Gift,
  MapPin,
  Pause,
  Pin,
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
  for (let i = 0; i < 3; i++) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date(guess))
    const v = Object.fromEntries(parts.map((p) => [p.type, p.value]))
    const repr = Date.UTC(+v.year, +v.month - 1, +v.day, +v.hour, +v.minute, +v.second)
    const want = Date.UTC(wantedYear, wantedMonth, wantedDay, 0, 0, 0)
    guess += want - repr
  }
  return guess
}

const haversineKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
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
  FJ: '🌴', FR: '🗼', FM: '🌊', GA: '🦍', GB: '👑', GD: '🌰', GE: '🍇', GH: '🥁',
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
  .filter((c) => c.independent && c.capital.length > 0)
  .map((c) => {
    const continent = continentMap[c.region] ?? null
    if (!continent) return null
    const timezone: string = getTimezonesForCountry(c.cca2)?.[0]?.name ?? 'UTC'
    const utcArrival = utcFromLocalMidnight(timezone, new Date(Date.UTC(2026, 11, 24)))
    return {
      city: c.capital[0],
      country: c.name.common,
      countryCode: c.cca2,
      continent,
      lat: c.latlng[0],
      lon: c.latlng[1],
      time: '12:00 AM',
      timezone,
      utcArrival,
      wave: new Date(utcArrival).toISOString().slice(11, 16),
      weather: 'Christmas Eve',
      temperature: '—',
      gifts: `${c.area < 100000 ? '1.2' : c.area < 1000000 ? '8.4' : '21.6'}M`,
    }
  })
  .filter((s): s is Stop => s !== null)
  .sort((a, b) => a.utcArrival - b.utcArrival)

const totalRouteKm = stops.reduce((sum, s, i) => {
  if (i === 0) return sum
  return sum + haversineKm(stops[i - 1].lat, stops[i - 1].lon, s.lat, s.lon)
}, 0)

const cumulativeKm: number[] = stops.reduce<number[]>((acc, s, i) => {
  if (i === 0) return [0]
  acc.push(acc[i - 1] + haversineKm(stops[i - 1].lat, stops[i - 1].lon, s.lat, s.lon))
  return acc
}, [])

// GeoJSON serializable para la fuente del mapa
const countryBoundariesData = JSON.parse(JSON.stringify(countryBoundaries))

function App() {
  const [progress, setProgress] = useState(54)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [muted, setMuted] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [continent, setContinent] = useState<'Todos' | Stop['continent']>('Todos')
  const [viewState, setViewState] = useState<ViewState>({
    longitude: 10, latitude: 18, zoom: 1.35,
    bearing: 0, pitch: 18,
    padding: { top: 0, bottom: 0, left: 0, right: 0 },
  })
  const mapRef = useRef<MapRef>(null)
  const prevStopIndexRef = useRef(-1)

  // País fijado — default Chile
  const [pinnedCode, setPinnedCode] = useState('CL')
  const [pinSearch, setPinSearch] = useState('')
  const [pinOpen, setPinOpen] = useState(false)

  const pinnedStop = useMemo(
    () => stops.find((s) => s.countryCode === pinnedCode) ?? stops[0],
    [pinnedCode],
  )
  const pinResults = useMemo(() => {
    if (!pinSearch.trim()) return []
    const q = pinSearch.toLowerCase()
    return stops.filter((s) =>
      s.country.toLowerCase().includes(q) || s.city.toLowerCase().includes(q)
    ).slice(0, 8)
  }, [pinSearch])

  const continents: Array<'Todos' | Stop['continent']> = ['Todos', 'América', 'Europa', 'Asia', 'África', 'Oceanía']
  const filteredStops = useMemo(
    () => continent === 'Todos' ? stops : stops.filter((s) => s.continent === continent),
    [continent],
  )

  // ── Santa siempre en coordenadas absolutas de stops[] global ──
  const routePosition = useMemo(() => {
    const scaled = (progress / 100) * (stops.length - 1)
    const idx = Math.max(0, Math.min(stops.length - 2, Math.floor(scaled)))
    const frac = scaled - idx
    const from = stops[idx]
    const to = stops[idx + 1] ?? from
    return {
      longitude: from.lon + (to.lon - from.lon) * frac,
      latitude: from.lat + (to.lat - from.lat) * frac,
      index: Math.min(stops.length - 1, Math.round(scaled)),
    }
  }, [progress])

  const activeStop = stops[routePosition.index]

  // ── Zoom al continente: encuadra la región; Santa sigue visible si está en ella ──
  useEffect(() => {
    const bounds: Record<Exclude<typeof continent, 'Todos'>, [[number, number], [number, number]]> = {
      América: [[-170, -56], [-32, 72]],
      Europa: [[-25, 34], [45, 72]],
      Asia: [[25, -10], [180, 78]],
      África: [[-20, -35], [52, 38]],
      Oceanía: [[105, -48], [180, 12]],
    }
    if (continent === 'Todos') {
      mapRef.current?.flyTo({ center: [10, 18], zoom: 1.35, pitch: 18, duration: 900 })
      return
    }
    mapRef.current?.fitBounds(bounds[continent], {
      padding: { top: 90, bottom: 110, left: 70, right: 70 },
      maxZoom: continent === 'Europa' ? 3.4 : 2.8,
      duration: 900,
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [continent])

  // ── Seguir a Santa durante reproducción ──
  useEffect(() => {
    if (!playing) return
    if (routePosition.index === prevStopIndexRef.current) return
    prevStopIndexRef.current = routePosition.index
    if (continent !== 'Todos') return // si hay filtro activo no interrumpir la vista
    mapRef.current?.flyTo({
      center: [routePosition.longitude, routePosition.latitude],
      zoom: Math.max(viewState.zoom, 2.5),
      duration: 1200,
      essential: true,
    })
  }, [routePosition.index, playing, routePosition.longitude, routePosition.latitude, viewState.zoom, continent])

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      setProgress((v) => v >= 100 ? 0 : Math.min(100, v + 0.08 * speed))
    }, 100)
    return () => window.clearInterval(id)
  }, [playing, speed])

  const globalRoute = useMemo(() => ({
    type: 'Feature' as const,
    properties: {},
    geometry: {
      type: 'LineString' as const,
      coordinates: filteredStops.map((s) => [s.lon, s.lat]),
    },
  }), [filteredStops])

  const delivered = Math.round(progress * 725000)

  const distanceTravelledKm = useMemo(() => {
    const scaled = (progress / 100) * (stops.length - 1)
    const idx = Math.min(stops.length - 2, Math.floor(scaled))
    const frac = scaled - idx
    const base = cumulativeKm[idx] ?? 0
    const seg = haversineKm(stops[idx].lat, stops[idx].lon,
      stops[idx + 1]?.lat ?? stops[idx].lat, stops[idx + 1]?.lon ?? stops[idx].lon)
    return Math.round(base + seg * frac)
  }, [progress])

  const christmasCountdown = useMemo(() => {
    const year = now.getUTCFullYear()
    let target = utcFromLocalMidnight(activeStop.timezone, new Date(Date.UTC(year, 11, 25)))
    if (target <= now.getTime())
      target = utcFromLocalMidnight(activeStop.timezone, new Date(Date.UTC(year + 1, 11, 25)))
    const rem = Math.max(0, target - now.getTime())
    const s = Math.floor(rem / 1000)
    return {
      days: Math.floor(s / 86400),
      hours: Math.floor((s % 86400) / 3600),
      minutes: Math.floor((s % 3600) / 60),
      seconds: s % 60,
      targetYear: new Date(target).getUTCFullYear(),
    }
  }, [now, activeStop.timezone])

  const topbarCountdown = useMemo(() => {
    const year = now.getUTCFullYear()
    const xmas = new Date(Date.UTC(year, 11, 25)).getTime()
    const target = xmas <= now.getTime() ? new Date(Date.UTC(year + 1, 11, 25)).getTime() : xmas
    const s = Math.floor(Math.max(0, target - now.getTime()) / 1000)
    return {
      days: Math.floor(s / 86400),
      hours: Math.floor((s % 86400) / 3600),
      minutes: Math.floor((s % 3600) / 60),
      seconds: s % 60,
    }
  }, [now])

  const pinnedArrivalCountdown = useMemo(() => {
    const rem = Math.max(0, pinnedStop.utcArrival - now.getTime())
    const s = Math.floor(rem / 1000)
    return {
      days: Math.floor(s / 86400),
      hours: Math.floor((s % 86400) / 3600),
      minutes: Math.floor((s % 3600) / 60),
      seconds: s % 60,
      arrived: rem === 0,
    }
  }, [now, pinnedStop])

  const pinnedStopIndex = useMemo(
    () => stops.findIndex((s) => s.countryCode === pinnedCode),
    [pinnedCode],
  )
  const stopsUntilPinned = Math.max(0, pinnedStopIndex - routePosition.index)

  const goToPrevStop = () => {
    const cur = routePosition.index
    const candidates = filteredStops
      .map((s) => stops.findIndex((g) => g.city === s.city && g.country === s.country))
      .filter((i) => i < cur)
    const target = candidates.length > 0 ? Math.max(...candidates) : 0
    setProgress((target / Math.max(1, stops.length - 1)) * 100)
    setPlaying(false)
  }

  const goToNextStop = () => {
    const cur = routePosition.index
    const candidates = filteredStops
      .map((s) => stops.findIndex((g) => g.city === s.city && g.country === s.country))
      .filter((i) => i > cur)
    const target = candidates.length > 0 ? Math.min(...candidates) : stops.length - 1
    setProgress((target / Math.max(1, stops.length - 1)) * 100)
    setPlaying(false)
  }

  // ── Contornos: inyectados en MapLibre cuando el estilo Carto está completamente listo ──
  const handleMapLoad = useCallback(() => {
    const map = mapRef.current?.getMap()
    if (!map) return

    const addBorders = () => {
      // Si ya están, no duplicar
      if (map.getSource('cb-src')) return

      try {
        map.addSource('cb-src', { type: 'geojson', data: countryBoundariesData })

        // Relleno tierra verde oscuro — primero en la pila para no tapar agua
        map.addLayer(
          { id: 'cb-fill', type: 'fill', source: 'cb-src',
            paint: { 'fill-color': '#1a4a52', 'fill-opacity': 0.80 } },
          map.getStyle().layers[1]?.id,   // sobre background, bajo todo lo demás
        )

        // Glow blanco suave
        map.addLayer({
          id: 'cb-glow', type: 'line', source: 'cb-src',
          paint: {
            'line-color': '#ffffff',
            'line-width': ['interpolate', ['linear'], ['zoom'], 1, 3, 4, 6, 8, 10],
            'line-opacity': 0.15, 'line-blur': 4,
          },
        })

        // Línea blanca sólida al tope de la pila
        map.addLayer({
          id: 'cb-line', type: 'line', source: 'cb-src',
          paint: {
            'line-color': '#ffffff',
            'line-width': ['interpolate', ['linear'], ['zoom'], 1, 1.2, 4, 1.8, 7, 2.8],
            'line-opacity': 0.80,
          },
        })
      } catch {
        // silenciar errores de capas duplicadas
      }
    }

    // styledata se dispara cada vez que el estilo termina de cargarse por completo
    map.on('styledata', addBorders)
    // también intentar inmediatamente por si el estilo ya estaba listo
    addBorders()
  }, [])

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
          <span>HASTA NAVIDAD</span>
          <strong>
            {topbarCountdown.days > 0
              ? `${topbarCountdown.days}d ${String(topbarCountdown.hours).padStart(2, '0')}h`
              : `${String(topbarCountdown.hours).padStart(2, '0')}:${String(topbarCountdown.minutes).padStart(2, '0')}:${String(topbarCountdown.seconds).padStart(2, '0')}`}
          </strong>
          <small>UTC {now.toISOString().slice(11, 19)}</small>
        </div>
        <button className="icon-button" onClick={() => setMuted((v) => !v)}
          aria-label={muted ? 'Activar sonido' : 'Silenciar'}>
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
              <button key={item} className={continent === item ? 'active' : ''}
                onClick={() => { setContinent(item); setPlaying(true) }}>
                {item}
              </button>
            ))}
          </div>
          <div className="stop-list">
            {filteredStops.map((stop, index) => {
              const globalIdx = stops.findIndex((s) => s.city === stop.city && s.country === stop.country)
              // parada activa: la más cercana en este continente a la posición actual de Santa
              const isActive = stop.city === activeStop.city && stop.country === activeStop.country
              // si Santa no está en este continente, resaltar la próxima parada de este continente
              const santaInContinent = filteredStops.some(
                (s) => s.city === activeStop.city && s.country === activeStop.country
              )
              const isNextInContinent = !santaInContinent &&
                globalIdx === filteredStops
                  .map((s) => stops.findIndex((g) => g.city === s.city && g.country === s.country))
                  .filter((i) => i >= routePosition.index)[0]
              return (
                <button
                  key={stop.city}
                  className={`stop-row ${(isActive || isNextInContinent) ? 'active' : ''} ${globalIdx < routePosition.index ? 'visited' : ''}`}
                  onClick={() => {
                    setProgress((globalIdx / Math.max(1, stops.length - 1)) * 100)
                    setPlaying(false)
                  }}
                >
                  <span className="stop-index">
                    {globalIdx < routePosition.index ? '✓' : String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="stop-copy">
                    <b>{stop.city}</b>
                    <small>{stop.country}</small>
                  </span>
                  <span className="stop-time">{stop.time}<small>{stop.wave} UTC</small></span>
                </button>
              )
            })}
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
            onMove={(e) => setViewState(e.viewState)}
            onLoad={handleMapLoad}
            mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-nolabels-gl-style/style.json"
            style={{ width: '100%', height: '100%' }}
            minZoom={1} maxZoom={8}
            attributionControl={false}
          >
            {/* Ruta animada */}
            <Source id="global-route" type="geojson" data={globalRoute}>
              <Layer id="route-glow" type="line"
                paint={{ 'line-color': '#7ddfd0', 'line-width': 7, 'line-opacity': 0.12, 'line-blur': 4 }} />
              <Layer id="route-line" type="line"
                paint={{ 'line-color': '#96eee0', 'line-width': 1.5, 'line-opacity': 0.9, 'line-dasharray': [2, 2] }} />
            </Source>

            {/* Banderas — TODOS los stops siempre renderizados, solo cambia opacidad */}
            {stops.map((stop) => {
              const globalIdx = stops.indexOf(stop)
              const isSelected = continent === 'Todos' || stop.continent === continent
              const isVisited = globalIdx <= routePosition.index
              const isActive = stop.city === activeStop.city && stop.country === activeStop.country
              return (
                <Marker key={`${stop.countryCode}-${stop.city}`}
                  longitude={stop.lon} latitude={stop.lat} anchor="center">
                  <button
                    className={`map-stop ${isVisited ? 'visited' : ''} ${isSelected ? 'selected' : 'dimmed'} ${isActive ? 'active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      setProgress((globalIdx / Math.max(1, stops.length - 1)) * 100)
                      setPlaying(false)
                    }}
                    aria-label={`${stop.city}, ${stop.country}`}
                  >
                    <span className="flag-shell">
                      <img src={`/flags/${stop.countryCode}.svg`} alt=""
                        className="country-flag" loading="lazy" draggable={false} />
                    </span>
                  </button>
                </Marker>
              )
            })}

            {/* Santa — posición siempre absoluta en stops[] global */}
            <Marker longitude={routePosition.longitude} latitude={routePosition.latitude} anchor="center">
              <motion.div className="santa-marker"
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}>
                <img src="/santa-sleigh.svg" alt="Trineo de Santa" draggable={false} />
              </motion.div>
            </Marker>

            <NavigationControl position="bottom-right" showCompass={false} />
          </Map>

          <article className="location-card">
            <div className="location-icon"><MapPin size={18} /></div>
            <div className="location-copy">
              <small>Santa is currently in · {activeStop.continent}</small>
              <h2>{activeStop.city}</h2>
              <p>{activeStop.country} · {activeStop.time} · {activeStop.timezone}</p>
            </div>
            <div className="weather">
              <Snowflake size={16} />
              <div>
                <b>{activeStop.temperature}</b>
                <small>{activeStop.weather}</small>
              </div>
            </div>
          </article>

          <div className="journey-controls">
            <button className="round-control" onClick={goToPrevStop} aria-label="Parada anterior">
              <ChevronLeft size={20} />
            </button>
            <button className="play-control" onClick={() => setPlaying((v) => !v)}
              aria-label={playing ? 'Pausar' : 'Reanudar'}>
              {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            </button>
            <button className="round-control" onClick={goToNextStop} aria-label="Siguiente parada">
              <ChevronRight size={20} />
            </button>
            <div className="speed-control">
              {[1, 2, 4].map((v) => (
                <button key={v} className={speed === v ? 'active' : ''} onClick={() => setSpeed(v)}>{v}×</button>
              ))}
            </div>
          </div>
        </section>

        <aside className="stats-panel">
          <div className="stat-card featured">
            <div className="stat-icon"><Gift size={20} /></div>
            <span>Gifts delivered</span>
            <strong>{activeStop.gifts}</strong>
            <small>in this region</small>
          </div>
          <div className="stat-card">
            <span>Journey progress</span>
            <div className="progress-ring"
              style={{ '--progress': `${progress * 3.6}deg` } as CSSProperties}>
              <b>{Math.round(progress)}%</b>
            </div>
          </div>
          <div className="stat-card route-distance">
            <span>Route distance</span>
            <strong>{distanceTravelledKm.toLocaleString()}</strong>
            <small>of {Math.round(totalRouteKm).toLocaleString()} km</small>
          </div>

          {/* País fijado */}
          <div className="stat-card pinned-country">
            <div className="pinned-header">
              <Pin size={11} />
              <span>Mi país</span>
              <button className="pin-change-btn"
                onClick={() => { setPinOpen((v) => !v); setPinSearch('') }}>
                cambiar
              </button>
            </div>
            <AnimatePresence>
              {pinOpen && (
                <motion.div className="pin-search-box"
                  initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
                  <input autoFocus type="text" placeholder="Buscar país…"
                    value={pinSearch} onChange={(e) => setPinSearch(e.target.value)}
                    className="pin-input" />
                  {pinResults.length > 0 && (
                    <ul className="pin-results">
                      {pinResults.map((s) => (
                        <li key={s.countryCode}>
                          <button onClick={() => { setPinnedCode(s.countryCode); setPinOpen(false); setPinSearch('') }}>
                            <img src={`/flags/${s.countryCode}.svg`} alt="" width={16} height={12} />
                            <span>{s.country}</span>
                            <small>{s.city}</small>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            <div className="pinned-flag">
              <img src={`/flags/${pinnedStop.countryCode}.svg`} alt={pinnedStop.country} />
            </div>
            <strong className="pinned-name">{pinnedStop.country}</strong>
            <p className="pinned-city">{pinnedStop.city}</p>
            {pinnedArrivalCountdown.arrived ? (
              <p className="pinned-arrived">🎅 ¡Santa ya llegó!</p>
            ) : (
              <>
                <p className="pinned-label">Santa llega en</p>
                <div className="pinned-time">
                  {pinnedArrivalCountdown.days > 0 && (
                    <span>{pinnedArrivalCountdown.days}<small>d</small></span>
                  )}
                  <span>{String(pinnedArrivalCountdown.hours).padStart(2, '0')}<small>h</small></span>
                  <span>{String(pinnedArrivalCountdown.minutes).padStart(2, '0')}<small>m</small></span>
                  <span>{String(pinnedArrivalCountdown.seconds).padStart(2, '0')}<small>s</small></span>
                </div>
                <p className="pinned-stops">
                  {stopsUntilPinned > 0
                    ? `${stopsUntilPinned} parada${stopsUntilPinned !== 1 ? 's' : ''} antes`
                    : 'Próxima parada'}
                </p>
              </>
            )}
          </div>

          <motion.div className="stat-card country-countdown"
            key={activeStop.countryCode}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <div className="countdown-symbol">
              {countrySymbols[activeStop.countryCode]
                ? <span aria-hidden="true">{countrySymbols[activeStop.countryCode]}</span>
                : <img src={`/flags/${activeStop.countryCode}.svg`} alt={activeStop.country} loading="eager" draggable={false} />}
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
