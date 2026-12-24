# GresK Frontend

[![CI](https://github.com/GresK-organitation/GresK-frontend/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/GresK-organitation/GresK-frontend/actions/workflows/ci.yml)

La web de GresK: la aplicación de quien va a conciertos, el panel de la promotora y la landing. Next.js 16 (App Router),
React 19, TypeScript y Tailwind 4. Los datos salen de la API de
[gresk-backend](https://github.com/GresK-organitation/GresK-backend).

## Puesta en marcha

Node 24 (`.nvmrc`) y npm.

```bash
npm ci
cp .env.example .env.local   # y rellena los valores
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) con el backend en marcha. `NEXT_PUBLIC_API_URL` es obligatoria: sin ella
la aplicación no arranca ni compila.

Antes de subir cambios, lo mismo que ejecuta la CI:

```bash
npm ci && npm run lint && npm run typecheck && npm test && npm run build
```

Los cinco recorridos con navegador (registro, compra, show, contrato y rider, encuesta) van contra el backend en Docker y tienen
su propio workflow. Cómo lanzarlos: [e2e/README.md](e2e/README.md).

| Comando | Para qué |
|---|---|
| `npm run test:watch` | Tests mientras se trabaja (Vitest y Testing Library) |
| `npm run test:coverage` | Cobertura de `lib/`. Por debajo del 70 % la CI falla |
| `npm run e2e` | Recorridos con Playwright y axe |
| `npm run analyze` | Qué pesa en cada página |
| `npm run landing:images` | Regenera las capturas de la landing y la imagen para compartir |

### Antes de publicar

- `NEXT_PUBLIC_SITE_URL`: la dirección pública. De ella salen el sitemap, `robots.txt` y la imagen al compartir.
- `LANDING_SURVEY_WEBHOOK_URL`: sin ella, en producción la encuesta avisa de que no puede guardar la respuesta.
- `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`: opcional. Sin ella no hay analítica.
- `lib/legal.ts` y las tres páginas legales: quedan datos marcados con `[COMPLETAR]`.

## Dónde está cada cosa

```
app/                 Rutas. Los paréntesis agrupan sin aparecer en la dirección
├── page.tsx         La landing para promotoras
├── (fan)/           Quien va a conciertos: feed, explora, events, my-tickets, perfil, journal…
├── (enlaces)/       Lo que se abre sin cuenta desde un enlace: contratos, riders, ADN musical
├── promoter/        El panel de la promotora, dentro de PromoterShell
├── admin/           Administración
└── api/             Solo la encuesta de la landing
components/          Por dominio
├── fan/             Una carpeta por pantalla o tema (explora, night, events, profile…)
├── promoter/        Las piezas del panel
├── landing/
├── auth/, navigation/, admin/
└── ui/              Piezas sin lógica de negocio: editorial.tsx, diálogos, menús
hooks/               Hooks que usan varias pantallas. El que solo usa una vive junto a ella
e2e/                 Recorridos con navegador
lib/
├── api/             Lo único que habla con el backend (ver abajo)
├── promoter/, events/, tickets/, profile/, discovery/   Reglas de cada dominio, sin React y con sus tests
└── utils/           Fechas, formato e imágenes
docs/                Arquitectura, sistema de diseño, sesión y tipos. docs/planning/ guarda planes, no documentación
```

### La API

- `lib/api/` tiene un archivo por módulo del backend y `lib/api/types/` los tipos de lo que se envía y se recibe.
- Todo pasa por `client.ts`: `request` (con sesión) y `publicRequest` (sin ella, también desde el servidor). ESLint impide usar
  `fetch` fuera de `lib/api`.
- Lo que falla llega como `ApiError`, con `status`, `code`, `detail`, `errors` y un `message` que se puede enseñar. No haber
  podido llegar al servidor es `status` 0.

### Más documentación

[Arquitectura](docs/ARCHITECTURE.md) · [Sistema de diseño](docs/DESIGN_SYSTEM.md) · [Sesión y roles](docs/AUTH.md) ·
[Tipos](docs/TYPES.md) · Normas y plan del refactor en `docs/engineering/` del backend

## Docker

Las variables `NEXT_PUBLIC_*` quedan fijadas al compilar, así que se pasan con `--build-arg`:

```bash
docker build -t gresk-frontend --build-arg NEXT_PUBLIC_API_URL=https://api.example.com .
docker run -p 3000:3000 gresk-frontend
```

El servidor de Next también llama a esa dirección (tendencias y enlaces compartidos), así que tiene que responder desde dentro
del contenedor: `http://localhost:8080` solo sirve sin Docker.
