import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Gift,
  MapPin,
  Pause,
  Play,
  Snowflake,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { geoMercator, geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import worldCountries from 'world-atlas/countries-110m.json'
import type { Topology, GeometryCollection } from 'topojson-specification'
import './App.css'

type Stop = {
  city: string
  country: string
  continent: 'América' | 'Europa' | 'Asia' | 'África' | 'Oceanía'
  lat: number
  lon: number
  time: string
  weather: string
  temperature: string
  gifts: string
}

const stops: Stop[] = [
  { city: 'Auckland', country: 'Nueva Zelanda', continent: 'Oceanía', lat: -36.85, lon: 174.76, time: '12:00 AM', weather: 'Clear', temperature: '19°C', gifts: '42.8M' },
  { city: 'Sydney', country: 'Australia', continent: 'Oceanía', lat: -33.87, lon: 151.21, time: '12:00 AM', weather: 'Clear', temperature: '24°C', gifts: '38.4M' },
  { city: 'Tokyo', country: 'Japón', continent: 'Asia', lat: 35.68, lon: 139.69, time: '12:00 AM', weather: 'Snow', temperature: '-2°C', gifts: '51.2M' },
  { city: 'Singapur', country: 'Singapur', continent: 'Asia', lat: 1.35, lon: 103.82, time: '12:00 AM', weather: 'Warm', temperature: '27°C', gifts: '12.6M' },
  { city: 'Dubái', country: 'Emiratos Árabes Unidos', continent: 'Asia', lat: 25.20, lon: 55.27, time: '12:00 AM', weather: 'Clear', temperature: '18°C', gifts: '8.1M' },
  { city: 'El Cairo', country: 'Egipto', continent: 'África', lat: 30.04, lon: 31.24, time: '12:00 AM', weather: 'Clear', temperature: '14°C', gifts: '18.7M' },
  { city: 'París', country: 'Francia', continent: 'Europa', lat: 48.86, lon: 2.35, time: '12:00 AM', weather: 'Snow', temperature: '-1°C', gifts: '22.9M' },
  { city: 'Londres', country: 'Reino Unido', continent: 'Europa', lat: 51.51, lon: -0.12, time: '12:00 AM', weather: 'Fog', temperature: '3°C', gifts: '24.1M' },
  { city: 'Reykjavík', country: 'Islandia', continent: 'Europa', lat: 64.14, lon: -21.94, time: '12:00 AM', weather: 'Snow', temperature: '-6°C', gifts: '2.4M' },
  { city: 'Anchorage', country: 'Estados Unidos', continent: 'América', lat: 61.22, lon: -149.90, time: '12:00 AM', weather: 'Snow', temperature: '-12°C', gifts: '1.8M' },
  { city: 'Los Ángeles', country: 'Estados Unidos', continent: 'América', lat: 34.05, lon: -118.24, time: '12:00 AM', weather: 'Clear', temperature: '12°C', gifts: '28.3M' },
  { city: 'Ciudad de México', country: 'México', continent: 'América', lat: 19.43, lon: -99.13, time: '12:00 AM', weather: 'Clear', temperature: '14°C', gifts: '18.9M' },
  { city: 'Chicago', country: 'Estados Unidos', continent: 'América', lat: 41.88, lon: -87.63, time: '12:00 AM', weather: 'Snow', temperature: '-5°C', gifts: '24.7M' },
  { city: 'Nueva York', country: 'Estados Unidos', continent: 'América', lat: 40.71, lon: -74.01, time: '12:00 AM', weather: 'Snow', temperature: '-4°C', gifts: '31.6M' },
  { city: 'Bogotá', country: 'Colombia', continent: 'América', lat: 4.71, lon: -74.07, time: '12:00 AM', weather: 'Rain', temperature: '16°C', gifts: '14.2M' },
  { city: 'Lima', country: 'Perú', continent: 'América', lat: -12.05, lon: -77.04, time: '12:00 AM', weather: 'Cloudy', temperature: '20°C', gifts: '10.4M' },
  { city: 'Santiago', country: 'Chile', continent: 'América', lat: -33.45, lon: -70.67, time: '12:00 AM', weather: 'Clear', temperature: '21°C', gifts: '9.8M' },
  { city: 'São Paulo', country: 'Brasil', continent: 'América', lat: -23.55, lon: -46.63, time: '12:00 AM', weather: 'Clear', temperature: '23°C', gifts: '19.1M' },
]

const worldTopology = worldCountries as unknown as Topology<{ countries: GeometryCollection }>
const countryFeatures = feature(worldTopology, worldTopology.objects.countries)

function App() {
  const [progress, setProgress] = useState(54)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [muted, setMuted] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [continent, setContinent] = useState<'Todos' | Stop['continent']>('Todos')

  const continents: Array<'Todos' | Stop['continent']> = ['Todos', 'América', 'Europa', 'Asia', 'África', 'Oceanía']
  const filteredStops = useMemo(
    () => continent === 'Todos' ? stops : stops.filter((stop) => stop.continent === continent),
    [continent],
  )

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

  const mapProjection = useMemo(() => {
    if (continent === 'Todos') {
      return geoNaturalEarth1().scale(175).translate([500, 250]).center([0, 4])
    }

    const views: Record<Stop['continent'], { center: [number, number]; scale: number }> = {
      América: { center: [-84, 8], scale: 390 },
      Europa: { center: [15, 50], scale: 680 },
      Asia: { center: [95, 30], scale: 520 },
      África: { center: [20, 2], scale: 520 },
      Oceanía: { center: [145, -25], scale: 700 },
    }
    const view = views[continent]
    return geoMercator().scale(view.scale).translate([500, 250]).center(view.center)
  }, [continent])

  const countryPath = useMemo(
    () => geoPath(mapProjection)(countryFeatures) ?? '',
    [mapProjection],
  )

  const projectStop = (stop: Stop) => {
    const point = mapProjection([stop.lon, stop.lat])
    return point ? { x: point[0], y: point[1] } : { x: 0, y: 0 }
  }

  const routePosition = useMemo(() => {
    const scaled = (progress / 100) * (filteredStops.length - 1)
    const index = Math.max(0, Math.min(filteredStops.length - 2, Math.floor(scaled)))
    const fraction = scaled - index
    const from = filteredStops[index]
    const to = filteredStops[index + 1] ?? from
    const lat = from.lat + (to.lat - from.lat) * fraction
    const lon = from.lon + (to.lon - from.lon) * fraction
    const currentStop = filteredStops[Math.min(filteredStops.length - 1, Math.round(scaled))]
    const point = mapProjection([lon, lat])
    return {
      point: point ? { x: point[0], y: point[1] } : { x: 0, y: 0 },
      currentStop,
      index: Math.round(scaled),
    }
  }, [progress, filteredStops, mapProjection])

  const polyline = filteredStops
    .map((stop, index) => {
      const point = projectStop(stop)
      return `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`
    })
    .join(' ')

  const activeDistance = filteredStops[Math.min(filteredStops.length - 1, routePosition.index)]
  const delivered = Math.round(progress * 725000)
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
            <span className="brand-live"><i /> LIVE JOURNEY</span>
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
                  setProgress(0)
                  setPlaying(false)
                }}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="stop-list">
            {filteredStops.map((stop, index) => (
              <button
                className={`stop-row ${index === routePosition.index ? 'active' : ''} ${index < routePosition.index ? 'visited' : ''}`}
                key={stop.city}
                onClick={() => setProgress(filteredStops.length === 1 ? 0 : (index / (filteredStops.length - 1)) * 100)}
              >
                <span className="stop-index">{index < routePosition.index ? '✓' : String(index + 1).padStart(2, '0')}</span>
                <span className="stop-copy">
                  <b>{stop.city}</b>
                  <small>{stop.country}</small>
                </span>
                <span className="stop-time">{stop.time}</span>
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

          <svg className="world-map" viewBox="0 0 1000 500" role="img" aria-label="Mapa del recorrido de Santa">
            <defs>
              <filter id="glow">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
              <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
                <path d="M 50 0 L 0 0 0 50" fill="none" stroke="rgba(151,190,192,.09)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="1000" height="500" fill="url(#grid)" />
            <g className="continents">
              <path d={countryPath} />
            </g>
            <path className="route-shadow" d={polyline} />
            <path className="route-line" d={polyline} />

            {filteredStops.map((stop, index) => {
              const point = projectStop(stop)
              return (
                <g key={stop.city} className={index <= routePosition.index ? 'stop-marker visited' : 'stop-marker'} transform={`translate(${point.x} ${point.y})`}>
                  <circle r="6" />
                  {index === routePosition.index && <circle className="marker-ring" r="13" />}
                </g>
              )
            })}

            <g className="santa-position" transform={`translate(${routePosition.point.x} ${routePosition.point.y})`} filter="url(#glow)">
              <ellipse className="santa-halo" cx="0" cy="10" rx="54" ry="20" />
              <g className="sleigh-art" transform="translate(-48 -31) scale(.78)">
                <path className="magic-trail" d="M72 54 C42 60 16 54 -20 65" />
                <path className="reins" d="M66 43 C86 43 96 35 112 31" />
                <g className="reindeer reindeer-one">
                  <ellipse cx="112" cy="31" rx="10" ry="6" />
                  <circle cx="122" cy="27" r="4" />
                  <path d="M124 24l7-8M128 23l8-2M124 24l-1-8" />
                  <path d="M106 36l-3 10M114 36l5 9" />
                  <path d="M104 46l-5 1M119 45l5 1" />
                </g>
                <g className="reindeer reindeer-two">
                  <ellipse cx="92" cy="40" rx="9" ry="5" />
                  <circle cx="101" cy="36" r="3.5" />
                  <path d="M103 33l7-7M106 32l7-1M103 33l-1-7" />
                  <path d="M87 44l-3 9M95 44l5 8" />
                </g>
                <path className="sled-runner" d="M16 50 C28 64 57 61 70 51" />
                <path className="sled-runner" d="M20 57 C31 69 61 67 73 57" />
                <path className="sleigh-body" d="M3 31 C8 25 18 23 25 27 L68 38 L63 49 L19 43 C10 42 5 38 3 31Z" />
                <path className="sleigh-rim" d="M10 29 C18 33 48 38 69 42" />
                <g className="santa">
                  <circle cx="29" cy="22" r="8" />
                  <path d="M21 28 C23 21 35 19 38 27 L42 38 L16 35Z" />
                  <path d="M22 16 L27 5 L33 15Z" />
                  <circle cx="27" cy="4" r="3" />
                  <path d="M22 22 Q29 27 36 22" />
                  <circle cx="38" cy="25" r="4" />
                </g>
                <rect className="gift gift-one" x="48" y="33" width="10" height="8" rx="2" />
                <rect className="gift gift-two" x="56" y="29" width="9" height="8" rx="2" />
              </g>
            </g>
          </svg>

          <article className="location-card">
            <div className="location-icon"><MapPin size={18} /></div>
            <div className="location-copy">
              <small>Santa is currently in</small>
              <h2>{activeDistance.city}</h2>
              <p>{activeDistance.country} · {activeDistance.time}</p>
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
        </aside>
      </section>
    </main>
  )
}

export default App
