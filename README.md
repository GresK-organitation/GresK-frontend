# GresK · Frontend

[![CI](https://github.com/GresK-organitation/GresK-frontend/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/GresK-organitation/GresK-frontend/actions/workflows/ci.yml)
[![E2E](https://github.com/GresK-organitation/GresK-frontend/actions/workflows/e2e.yml/badge.svg?branch=dev)](https://github.com/GresK-organitation/GresK-frontend/actions/workflows/e2e.yml)
[![Cobertura mínima de lib: 70 %](https://img.shields.io/badge/cobertura%20de%20lib-%E2%89%A5%2070%20%25%20(la%20exige%20la%20CI)-black)](#tests)
[![Licencia: propietaria](https://img.shields.io/badge/licencia-propietaria-black)](LICENSE)

**GresK es la plataforma de la música en directo de Barcelona.** Este repositorio es toda su web: lo que ve el público y lo que usa la promotora para trabajar. Los datos salen de la API de
[GresK-backend](https://github.com/GresK-organitation/GresK-backend), donde está también la [arquitectura del conjunto](https://github.com/GresK-organitation/GresK-backend/blob/dev/docs/architecture.md).

| Parte | Para quién | Dónde |
|---|---|---|
| **Landing** | Quien aún no conoce GresK: la app, el panel y una encuesta para el público y otra para promotoras | `/` y `/ca` |
| **App de fans** | Quien va a conciertos: descubrir, comprar, entrar, valorar y recordar. Se puede instalar en el móvil | `/feed`, `/explora`, `/my-tickets`, `/perfil`… |
| **CRM** | La promotora: producciones, reservas, artistas, contratos, riders, correo y finanzas | `/promoter` |
| **Administración** | El equipo de GresK: aprobar promotoras y moderar | `/admin/dashboard` |

| CRM: producciones | App de fans: Explora |
|---|---|
| ![Lista de producciones con su etapa, ventas y lo que requiere atención](public/landing/producciones-1080.webp) | <img src="public/landing/app-explora-1080.webp" alt="Pantalla Explora con el artista del día" height="330"> |

<!-- [COMPLETAR] GIF o vídeo de un minuto con la compra de una entrada desde el móvil. -->

## Arranque

Con Node 24 (`.nvmrc`), npm y el [backend en marcha](https://github.com/GresK-organitation/GresK-backend#arranque):

```bash
npm ci
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Abre http://localhost:3000. Los valores de ejemplo apuntan a un backend en `localhost:8080`.

## Stack

Next.js 16 (App Router y Turbopack), React 19, TypeScript estricto, Tailwind 4 y Radix. Mapbox para los mapas y Recharts para los gráficos. Vitest, Testing Library, Playwright y axe para los tests.

> Next.js 16 cambia cosas respecto a versiones anteriores. Antes de tocar sus APIs, mira la guía en `node_modules/next/dist/docs/`.

## Variables de entorno

Están explicadas en [`.env.example`](.env.example). Las `NEXT_PUBLIC_*` llegan al navegador y **quedan fijadas al compilar**: nunca un secreto en ellas.

| Variable | ¿Hace falta? | Para qué |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | **Sí**: sin ella no arranca ni compila | La dirección del backend |
| `NEXT_PUBLIC_SITE_URL` | En producción | Sitemap, enlaces canónicos e imagen al compartir |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Para ver los mapas | Token público de Mapbox |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD` | No | Nube de Cloudinary de las fotos |
| `NEXT_PUBLIC_LANDING_ONLY` | No | Con `true` publica solo la landing, las encuestas y las páginas legales, sin backend |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | No | Visitas de la landing. Sin ella no se mide nada |
| `LANDING_SURVEY_WEBHOOK_URL`, `LANDING_SURVEY_WEBHOOK_SECRET` | En producción | Guardar la encuesta en Google Sheets ([cómo](docs/LANDING_SURVEY_SHEETS.md)). Solo de servidor |

## Scripts

| Comando | Para qué |
|---|---|
| `npm run dev` | Desarrollo |
| `npm run build`, `npm start` | Compilar y servir lo compilado |
| `npm run lint`, `npm run typecheck` | ESLint sin avisos permitidos, y TypeScript |
| `npm test`, `npm run test:watch`, `npm run test:coverage` | Tests, tests mientras se trabaja y cobertura de `lib/` |
| `npm run e2e:build`, `npm run e2e` | Compilar para los recorridos y lanzarlos ([guía](e2e/README.md)) |
| `npm run analyze` | Qué pesa en cada página |
| `npm run landing:images` | Regenerar las capturas de la landing y la imagen para compartir |
| `npm run routes:update` | Actualizar la lista de rutas del backend con la que se comprueba el cliente de la API |

## Estructura

```
app/                 Rutas. Los paréntesis agrupan sin aparecer en la dirección
├── page.tsx, ca/    La landing, en castellano y en catalán
├── (fan)/           La app de fans
├── (enlaces)/       Lo que se abre sin cuenta desde un enlace: contratos, riders, ADN musical
├── (legal)/         Aviso legal, privacidad y cookies
├── registro/, trabaja-con-nosotros/   Alta de fan y solicitud de promotora
├── promoter/        El CRM, dentro de PromoterShell
├── admin/           Administración
└── api/             Solo la encuesta de la landing
components/          Por dominio
├── fan/             Una carpeta por pantalla o tema (explora, night, events, profile…)
├── promoter/        Las piezas del panel
├── landing/, auth/, navigation/, admin/
└── ui/              Piezas sin lógica de negocio: editorial.tsx, diálogos, menús
hooks/               Los que usan varias pantallas. El que solo usa una vive junto a ella
lib/
├── api/             Lo único que habla con el backend, y sus tipos
├── promoter/, events/, tickets/, profile/, discovery/   Reglas de cada dominio, sin React y con sus tests
└── utils/           Fechas, formato e imágenes
e2e/                 Recorridos con navegador
docs/                Documentación. docs/planning/ guarda planes, no cómo es el código
```

## Convenciones

**Componentes**

- Una página reúne datos y piezas. Si crece, sus partes van a `components/<dominio>/`.
- Ficheros en `kebab-case`; `"use client"` solo donde hace falta estado o navegador.
- Las reglas que se puedan equivocar (dinero, fechas, estados) van a `lib/<dominio>/` con su test al lado, no dentro del componente.
- Los datos se piden con `useLoad`, no con `useEffect` y `useState`.

**Cliente de la API**

- `lib/api/` tiene un archivo por módulo del backend, y `lib/api/types/` lo que se envía y se recibe ([tipos](docs/TYPES.md)).
- Todo pasa por `client.ts`: `request` con sesión y `publicRequest` sin ella, también desde el servidor. ESLint impide usar `fetch` fuera.
- Lo que falla llega como `ApiError`, con `status`, `code`, `detail`, `errors` y un `message` que se puede enseñar. No haber podido llegar al servidor es `status` 0.

**Estilos**

- Tailwind y las piezas de `components/ui/editorial.tsx`. Lo nuevo se hace en el lenguaje editorial: [sistema de diseño](docs/DESIGN_SYSTEM.md).
- Accesibilidad WCAG 2.1 AA, vigilada por ESLint y axe.

**Ramas, commits y pull requests:** como en el [backend](https://github.com/GresK-organitation/GresK-backend/blob/dev/CONTRIBUTING.md). Se trabaja sobre `dev`.

## Tests

| Qué | Con qué | Dónde |
|---|---|---|
| Reglas y cliente de la API | Vitest | `lib/**/*.test.ts` |
| Formularios y componentes con lógica | Testing Library, con la API simulada | `*.test.tsx`, junto al componente |
| Registro, compra, show, contrato y rider, y encuesta | Playwright y axe, contra el backend de verdad en Docker | `e2e/` |

`lib/` no puede bajar del 70 % de líneas cubiertas. Antes de subir cambios, lo mismo que la CI:

```bash
npm ci && npm run lint && npm run typecheck && npm run test:coverage && npm run build
```

## Despliegue

**En Vercel.** Al subir a `main`, y si pasan los tests, [`deploy.yml`](.github/workflows/deploy.yml) publica la web y crea la etiqueta de la versión del `package.json`. Cómo se prepara la
primera vez, qué variables lleva y cuánto cuesta está en la [guía de despliegue](https://github.com/GresK-organitation/GresK-backend/blob/dev/docs/deployment.md) del backend.

**En cualquier otro sitio, con Docker.** Las `NEXT_PUBLIC_*` se pasan al construir la imagen, así que hay **una imagen por entorno**:

```bash
docker build -t gresk-frontend --build-arg NEXT_PUBLIC_API_URL=https://api.gresk.es --build-arg NEXT_PUBLIC_SITE_URL=https://gresk.es .
```

```bash
docker run -p 3000:3000 -e LANDING_SURVEY_WEBHOOK_URL=https://script.google.com/… gresk-frontend
```

- **La web y la API tienen que compartir dominio** (`gresk.es` y `api.gresk.es`). Si no, la sesión se pierde al recargar.
- **El servidor de Next también llama a la API** (tendencias y enlaces compartidos): la dirección tiene que responder desde dentro del contenedor.
- **Volver atrás** es publicar la versión anterior (en Vercel, *Instant Rollback*): la web no guarda datos.
- **El orden:** primero el backend y después la web.

Antes de publicar hay que rellenar lo marcado con `[COMPLETAR]` en `lib/legal.ts` y en las tres páginas legales.

## Documentación

| Documento | Qué cuenta |
|---|---|
| [Arquitectura](docs/ARCHITECTURE.md) | Capas, servidor o cliente, datos, errores y todas las rutas |
| [Pantallas](docs/SCREENS.md) | Qué enseña cada una, en qué orden y por qué |
| [Sistema de diseño](docs/DESIGN_SYSTEM.md) | Lenguaje visual, piezas y accesibilidad |
| [Sesión y roles](docs/AUTH.md) | Cómo se guarda y se renueva la sesión |
| [Tipos](docs/TYPES.md) | Los tipos de la API |
| [Cambios](CHANGELOG.md) | Qué ha cambiado en cada versión |
| [Funcionalidades](https://github.com/GresK-organitation/GresK-backend/blob/dev/docs/features/README.md) | Cada flujo de principio a fin, en el backend |

## Licencia

Propietaria. Todos los derechos reservados: ver [`LICENSE`](LICENSE).
