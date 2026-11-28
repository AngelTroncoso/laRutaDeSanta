# La Ruta de Santa

Tracker global interactivo para seguir el recorrido de Santa por cada país, construido con React, TypeScript y Vite.

## Funciones

- Mapa mundial interactivo con MapLibre GL.
- Recorrido animado con trineo vectorial y renos.
- 194 países independientes con capital y bandera SVG local.
- Filtro por América, Europa, Asia, África y Oceanía.
- Encadres y rutas responsivos para cada continente.
- Llegadas simuladas a las 12:00 AM hora local.
- Cuenta regresiva en tiempo real hasta el 25 de diciembre según la zona IANA del país activo.
- Controles de reproducción, velocidad, navegación y panel de estadísticas.
- Marcadores, rutas y símbolos representativos adaptados al país seleccionado.

## Stack

- React 19
- TypeScript
- Vite
- MapLibre GL y react-map-gl
- Motion
- Lucide React
- world-countries
- countries-and-timezones
- country-flag-icons
- world-atlas y topojson-client

## Desarrollo local

```bash
npm install
npm run dev
```

## Producción

```bash
npm run build
npm run preview
```

El directorio `dist` se genera automáticamente y puede desplegarse directamente en Vercel.

## Verificaciones

```bash
npm run lint
npm run build
```

El proyecto incluye 265 banderas SVG locales. Las 194 rutas independientes con capital verificadas tienen su archivo de bandera correspondiente.
