<div align="center">

# 🎅 La Ruta de Santa

**Un tracker global e interactivo para seguir el viaje navideño más esperado del año.**

[![Live Demo](https://img.shields.io/badge/🚀_Ver_app-Vercel-ff6b6b?style=for-the-badge)](https://la-ruta-de-santa.vercel.app)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)

</div>

---

## 🌍 Sobre el proyecto

**La Ruta de Santa** visualiza una travesía navideña por todo el planeta usando un mapa oscuro e interactivo. La aplicación combina geografía, zonas horarias, banderas locales y animaciones para crear una experiencia inmersiva con controles de reproducción y navegación por continentes.

### ✨ Experiencia interactiva

- 🗺️ **Mapa mundial oscuro** construido con MapLibre GL y visualizado con Carto Basemaps.
- 🛷 **Recorrido animado** con trineo flotante y marcadores geográficos.
- 🚩 **265 banderas SVG locales** para una representación visual rápida y fiel.
- 🌎 **Filtros regionales** para América, Europa, Asia, África y Oceanía.
- ⏱️ **Reloj global** y cuenta regresiva dinámica hasta el 25 de diciembre.
- 🌙 **Llegadas simuladas** a las 12:00 AM según la zona horaria IANA de cada país.
- 🎮 **Controles de reproducción** con pausa, avance, retroceso y velocidades 1×, 2× y 4×.
- 📊 **Panel de estadísticas** con progreso, distancia aproximada y regalos entregados.
- 📱 **Diseño adaptable** preparado para diferentes tamaños de pantalla.

---

## 🚀 Tecnologías

| Tecnología | Uso principal |
|---|---|
| ⚛️ **React 19** | Construcción de la interfaz |
| 🔷 **TypeScript** | Tipado seguro y robustez |
| ⚡ **Vite** | Desarrollo y compilación ultrarrápida |
| 🗺️ **MapLibre GL** | Renderizado del mapa interactivo |
| 🧭 **react-map-gl** | Integración de React con MapLibre |
| 🎞️ **Motion** | Animaciones de interfaz |
| 🎨 **Lucide React** | Iconografía vectorial |
| 🌐 **world-atlas + TopoJSON** | Límites geográficos mundiales |
| 🌍 **world-countries** | Datos de países, regiones y capitales |
| 🕰️ **countries-and-timezones** | Resolución de zonas horarias |
| 🏳️ **country-flag-icons** | Recursos de banderas por país |
| 🔍 **Oxlint** | Verificación y calidad del código |

<div align="center">

![TypeScript](https://img.shields.io/badge/TypeScript-59.6%25-3178C6?style=flat-square)
![CSS](https://img.shields.io/badge/CSS-39.3%25-1572B6?style=flat-square&logo=css3&logoColor=white)
![HTML](https://img.shields.io/badge/HTML-1.1%25-E34F26?style=flat-square&logo=html5&logoColor=white)

</div>

---

## 🧭 Arquitectura principal

```text
laRutaDeSanta/
├── public/
│   ├── flags/              # Banderas SVG locales
│   └── santa-sleigh.svg    # Recursos visuales
├── src/
│   ├── App.tsx             # Estado, datos y experiencia principal
│   ├── App.css             # Estilos de la interfaz
│   ├── index.css           # Estilos globales
│   └── main.tsx            # Punto de entrada de React
├── vite.config.ts          # Configuración de Vite
├── tsconfig*.json          # Configuración de TypeScript
├── vercel.json             # Configuración de despliegue
└── package.json            # Dependencias y scripts
```

---

## ⚙️ Instalación y desarrollo

### Requisitos

- Node.js 18 o superior
- npm

### 1. Clonar el repositorio

```bash
git clone https://github.com/AngelTroncoso/laRutaDeSanta.git
cd laRutaDeSanta
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Iniciar el servidor local

```bash
npm run dev
```

Vite mostrará la URL local disponible, normalmente: `http://localhost:5173`

---

## 📦 Comandos disponibles

| Comando | Acción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Ejecuta TypeScript y genera el build de producción |
| `npm run preview` | Previsualiza el contenido generado |
| `npm run lint` | Ejecuta Oxlint sobre el proyecto |

### 🏗️ Build de producción

```bash
npm run build
```

La salida se genera en el directorio `dist/` y puede desplegarse directamente en Vercel o cualquier hosting estático compatible con Vite.

### ✅ Verificación completa

```bash
npm run lint
npm run build
```

---

## 🌐 Demo

Puedes explorar la aplicación desplegada en:

👉 **https://la-ruta-de-santa.vercel.app**

---

## 🗺️ Datos destacados

- 194 países independientes utilizados para calcular las rutas.
- 265 banderas SVG disponibles localmente.
- Cinco regiones geográficas navegables.
- Llegadas calculadas usando zonas horarias IANA.
- Límites geográficos renderizados desde World Atlas.

---

## 🤝 Contribuciones

Las contribuciones son bienvenidas.

1. Haz un fork del proyecto.
2. Crea una rama: `git checkout -b feature/nueva-funcionalidad`
3. Realiza tus cambios y haz commit.
4. Abre un Pull Request.

```bash
git checkout -b feature/nueva-funcionalidad
git commit -m "Agrega nueva funcionalidad"
git push origin feature/nueva-funcionalidad
```

---

<div align="center">

Hecho con React, TypeScript y mucha magia navideña por

**[Angel Troncoso](https://github.com/AngelTroncoso)**

</div>
