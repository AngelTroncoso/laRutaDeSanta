import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Map, { Marker, NavigationControl, Source, Layer } from 'react-map-gl/maplibre'
import type { MapRef } from 'react-map-gl/maplibre'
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
import type * as GeoJSON from 'geojson'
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

/** Distancia en km entre dos puntos usando la fórmula de Haversine */
const haversineKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2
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
  FJ: '🌴', FR: '🗼', GA: '🦍', GB: '👑', GD: '🌰', GE: '🍇', GH: '🥁', FM: '🌊',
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
    const timezone: string = getTimezonesForCountry(country.cca2)?.[0]?.name ?? 'UTC'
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

/** Distancia total acumulada de la ruta completa (km) */
const totalRouteKm = stops.reduce((sum, stop, i) => {
  if (i === 0) return sum
  const prev = stops[i - 1]
  return sum + haversineKm(prev.lat, prev.lon, stop.lat, stop.lon)
}, 0)

/** Distancia acumulada hasta cada parada (índice i → km recorridos) */
const cumulativeKm: number[] = stops.reduce<number[]>((acc, stop, i) => {
  if (i === 0) return [0]
  const prev = stops[i - 1]
  acc.push((acc[i - 1] ?? 0) + haversineKm(prev.lat, prev.lon, stop.lat, stop.lon))
  return acc
}, [])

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
  const prevStopIndexRef = useRef(-1)
  const bordersAddedRef = useRef(false)

  /** Agrega las capas de contorno directamente al mapa una vez que el estilo cargó */
  const handleMapLoad = () => {
    const map = mapRef.current?.getMap()
    if (!map || bordersAddedRef.current) return
    bordersAddedRef.current = true

    // Fuente GeoJSON con los límites de países
    map.addSource('country-borders-src', {
      type: 'geojson',
      data: countryBoundaries as GeoJSON.FeatureCollection,
    })

    // Relleno de tierra — debajo de todo lo demás
    map.addLayer({
      id: 'cb-fill',
      type: 'fill',
      source: 'country-borders-src',
      paint: { 'fill-color': '#1a4a52', 'fill-opacity': 0.78 },
    }, map.getStyle().layers?.[1]?.id) // justo encima del background

    // Glow blanco difuso
    map.addLayer({
      id: 'cb-glow',
      type: 'line',
      source: 'country-borders-src',
      paint: {
        'line-color': '#ffffff',
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, 4, 5, 8, 8, 14],
        'line-opacity': 0.14,
        'line-blur': 5,
      },
    })

    // Línea blanca sólida — siempre visible
    map.addLayer({
      id: 'cb-line',
      type: 'line',
      source: 'country-borders-src',
      paint: {
        'line-color': '#ffffff',
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, 1.4, 4, 2.0, 7, 3.0],
        'line-opacity': 0.75,
      },
    })
  }

  // País fijado — default Chile (CL)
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
    return stops
      .filter((s) => s.country.toLowerCase().includes(q) || s.city.toLowerCase().includes(q))
      .slice(0, 8)
  }, [pinSearch])

  const continents: Array<'Todos' | Stop['continent']> = ['Todos', 'América', 'Europa', 'Asia', 'África', 'Oceanía']
  const filteredStops = useMemo(
    () => (continent === 'Todos' ? stops : stops.filter((stop) => stop.continent === continent)),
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
      mapRef.current?.flyTo({ center: [10, 18], zoom: 1.35, pitch: 18, duration: 900 })
      return
    }

    // Al filtrar por continente, si Santa no está en ese continente,
    // centramos el mapa en la región pero NO movemos a Santa — él sigue su ruta global.
    // Si Santa SÍ está en el continente, lo incluimos en el encuadre.
    const santaInContinent = activeDistance.continent === continent
    if (santaInContinent) {
      mapRef.current?.flyTo({
        center: [routePosition.longitude, routePosition.latitude],
        zoom: 3,
        duration: 900,
      })
    } else {
      mapRef.current?.fitBounds(bounds[continent], {
        padding: { top: 90, bottom: 110, left: 70, right: 70 },
        maxZoom: continent === 'Europa' ? 3.4 : 2.8,
        duration: 900,
      })
    }
  }, [continent, activeDistance.continent, routePosition.longitude, routePosition.latitude])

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
    return { longitude: lon, latitude: lat, currentStop, index: Math.round(scaled) }
  }, [progress])

  /** Seguir a Santa en el mapa cuando cambia de parada durante la reproducción */
  useEffect(() => {
    if (!playing) return
    if (routePosition.index === prevStopIndexRef.current) return
    prevStopIndexRef.current = routePosition.index
    mapRef.current?.flyTo({
      center: [routePosition.longitude, routePosition.latitude],
      zoom: Math.max(viewState.zoom, 2.5),
      duration: 1200,
      essential: true,
    })
  }, [routePosition.index, playing, routePosition.longitude, routePosition.latitude, viewState.zoom])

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

  /** Distancia recorrida calculada con Haversine hasta la posición actual */
  const distanceTravelledKm = useMemo(() => {
    const scaled = (progress / 100) * (stops.length - 1)
    const index = Math.min(stops.length - 2, Math.floor(scaled))
    const fraction = scaled - index
    const base = cumulativeKm[index] ?? 0
    const segmentKm = haversineKm(
      stops[index].lat,
      stops[index].lon,
      stops[index + 1]?.lat ?? stops[index].lat,
      stops[index + 1]?.lon ?? stops[index].lon,
    )
    return Math.round(base + segmentKm * fraction)
  }, [progress])

  /** Cuenta regresiva real hasta el 25 de diciembre según la zona horaria de la parada activa */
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
    return { days, hours, minutes, seconds, targetYear: new Date(target).getUTCFullYear() }
  }, [now, activeDistance.timezone])

  /** Cuenta regresiva real hasta Navidad en hora UTC para la topbar */
  const topbarCountdown = useMemo(() => {
    const year = now.getUTCFullYear()
    const nextXmas = new Date(Date.UTC(year, 11, 25, 0, 0, 0))
    const target = nextXmas.getTime() <= now.getTime()
      ? new Date(Date.UTC(year + 1, 11, 25, 0, 0, 0)).getTime()
      : nextXmas.getTime()
    const remaining = Math.max(0, target - now.getTime())
    const totalSeconds = Math.floor(remaining / 1000)
    const days = Math.floor(totalSeconds / 86400)
    const hours = Math.floor((totalSeconds % 86400) / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60
    return { days, hours, minutes, seconds }
  }, [now])

  /** Cuenta regresiva hasta que Santa llega al país fijado */
  const pinnedArrivalCountdown = useMemo(() => {
    const remaining = Math.max(0, pinnedStop.utcArrival - now.getTime())
    const totalSeconds = Math.floor(remaining / 1000)
    const days = Math.floor(totalSeconds / 86400)
    const hours = Math.floor((totalSeconds % 86400) / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60
    return { days, hours, minutes, seconds, arrived: remaining === 0 }
  }, [now, pinnedStop])

  /** Paradas que faltan hasta llegar al país fijado */
  const pinnedStopIndex = useMemo(
    () => stops.findIndex((s) => s.countryCode === pinnedCode),
    [pinnedCode],
  )
  const stopsUntilPinned = Math.max(0, pinnedStopIndex - routePosition.index)

  const goToPrevStop = () => {
    const currentGlobal = routePosition.index
    // Busca la parada filtrada inmediatamente anterior al índice global actual
    const candidates = filteredStops
      .map((s) => stops.findIndex((g) => g.city === s.city && g.country === s.country))
      .filter((idx) => idx < currentGlobal)
    const targetIdx = candidates.length > 0 ? Math.max(...candidates) : 0
    setProgress((targetIdx / Math.max(1, stops.length - 1)) * 100)
    setPlaying(false)
  }

  /** Ir a la siguiente parada dentro de las paradas filtradas */
  const goToNextStop = () => {
    const currentGlobal = routePosition.index
    const candidates = filteredStops
      .map((s) => stops.findIndex((g) => g.city === s.city && g.country === s.country))
      .filter((idx) => idx > currentGlobal)
    const targetIdx = candidates.length > 0 ? Math.min(...candidates) : stops.length - 1
    setProgress((targetIdx / Math.max(1, stops.length - 1)) * 100)
    setPlaying(false)
  }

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

        {/* Cuenta regresiva real hasta el 25 de diciembre en UTC */}
        <div className="countdown" aria-label="Countdown until Christmas">
          <span>HASTA NAVIDAD</span>
          <strong>
            {topbarCountdown.days > 0
              ? `${topbarCountdown.days}d ${String(topbarCountdown.hours).padStart(2, '0')}h`
              : `${String(topbarCountdown.hours).padStart(2, '0')}:${String(topbarCountdown.minutes).padStart(2, '0')}:${String(topbarCountdown.seconds).padStart(2, '0')}`}
          </strong>
          <small>UTC {now.toISOString().slice(11, 19)}</small>
        </div>

        <button
          className="icon-button"
          onClick={() => setMuted((value) => !value)}
          aria-label={muted ? 'Activar sonido' : 'Silenciar'}
        >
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
                  const globalIndex = stops.findIndex(
                    (item) => item.city === stop.city && item.country === stop.country,
                  )
                  setProgress((globalIndex / Math.max(1, stops.length - 1)) * 100)
                  setPlaying(false)
                }}
              >
                <span className="stop-index">
                  {index < routePosition.index ? '✓' : String(index + 1).padStart(2, '0')}
                </span>
                <span className="stop-copy">
                  <b>{stop.city}</b>
                  <small>{stop.country}</small>
                </span>
                <span className="stop-time">
                  {stop.time}
                  <small>{stop.wave} UTC</small>
                </span>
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
            onLoad={handleMapLoad}
            mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-nolabels-gl-style/style.json"
            style={{ width: '100%', height: '100%' }}
            minZoom={1}
            maxZoom={8}
            attributionControl={false}
          >
            <Source id="global-route" type="geojson" data={globalRoute}>
              <Layer
                id="route-glow"
                type="line"
                paint={{ 'line-color': '#7ddfd0', 'line-width': 7, 'line-opacity': 0.12, 'line-blur': 4 }}
              />
              <Layer
                id="route-line"
                type="line"
                paint={{
                  'line-color': '#96eee0',
                  'line-width': 1.5,
                  'line-opacity': 0.9,
                  'line-dasharray': [2, 2],
                }}
              />
            </Source>

            {stops.map((stop) => {
              const globalIndex = stops.findIndex(
                (item) => item.city === stop.city && item.country === stop.country,
              )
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

          {/* Tarjeta de ubicación — incluye continente */}
          <article className="location-card">
            <div className="location-icon"><MapPin size={18} /></div>
            <div className="location-copy">
              <small>Santa is currently in · {activeDistance.continent}</small>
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
            <button
              className="round-control"
              onClick={goToPrevStop}
              aria-label="Parada anterior"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              className="play-control"
              onClick={() => setPlaying((value) => !value)}
              aria-label={playing ? 'Pausar recorrido' : 'Reanudar recorrido'}
            >
              {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            </button>
            <button
              className="round-control"
              onClick={goToNextStop}
              aria-label="Siguiente parada"
            >
              <ChevronRight size={20} />
            </button>
            <div className="speed-control">
              {[1, 2, 4].map((value) => (
                <button
                  key={value}
                  className={speed === value ? 'active' : ''}
                  onClick={() => setSpeed(value)}
                >
                  {value}×
                </button>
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
            <div
              className="progress-ring"
              style={{ '--progress': `${progress * 3.6}deg` } as CSSProperties}
            >
              <b>{Math.round(progress)}%</b>
            </div>
          </div>

          {/* Distancia calculada con Haversine */}
          <div className="stat-card route-distance">
            <span>Route distance</span>
            <strong>{distanceTravelledKm.toLocaleString()}</strong>
            <small>of {Math.round(totalRouteKm).toLocaleString()} km</small>
          </div>

          {/* ── País fijado ── */}
          <div className="stat-card pinned-country">
            <div className="pinned-header">
              <Pin size={11} />
              <span>Mi país</span>
              <button
                className="pin-change-btn"
                onClick={() => { setPinOpen((v) => !v); setPinSearch('') }}
                aria-label="Cambiar país fijado"
              >
                cambiar
              </button>
            </div>

            <AnimatePresence>
              {pinOpen && (
                <motion.div
                  className="pin-search-box"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  <input
                    autoFocus
                    type="text"
                    placeholder="Buscar país…"
                    value={pinSearch}
                    onChange={(e) => setPinSearch(e.target.value)}
                    className="pin-input"
                  />
                  {pinResults.length > 0 && (
                    <ul className="pin-results">
                      {pinResults.map((s) => (
                        <li key={s.countryCode}>
                          <button
                            onClick={() => {
                              setPinnedCode(s.countryCode)
                              setPinOpen(false)
                              setPinSearch('')
                            }}
                          >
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
