# GresK — Arquitectura Frontend

## Stack
- **Framework**: Next.js 16.2.2 — App Router (no Pages Router)
- **Lenguaje**: TypeScript strict
- **Estilos**: Tailwind CSS v4 (PostCSS)
- **Fuentes**: `next/font/google` — Geist Sans + Geist Mono
- **Iconos**: `lucide-react` (⚠️ `Instagram` no existe — usar `Link2`)
- **Imágenes**: `next/image` con `fill` + `object-cover grayscale`
- **Estado global**: React Context (`lib/auth-context.tsx`)
- **Datos**: Mock data estática (`lib/mock-data.ts`) — sin backend real

---

## Estructura de carpetas

```
GresK-frontend/
├── app/                          # App Router — cada carpeta = ruta
│   ├── layout.tsx                # Root layout: fuentes, AuthProvider
│   ├── globals.css               # Variables CSS, reset
│   ├── page.tsx                  # / → Homepage (flash deals + mapa)
│   ├── feed/
│   │   └── page.tsx              # /feed → Feed usuario logueado
│   ├── discover/
│   │   └── page.tsx              # /discover → Búsqueda y filtros
│   ├── events/
│   │   └── [id]/page.tsx         # /events/[id] → Detalle evento (DICE-style)
│   ├── last-minute/
│   │   └── [id]/page.tsx         # /last-minute/[id] → Flash deal detalle
│   ├── my-events/
│   │   ├── page.tsx              # /my-events → Historial + pendientes
│   │   └── [id]/review/page.tsx  # /my-events/[id]/review → Valorar evento
│   └── promoter/
│       ├── page.tsx              # /promoter → Dashboard promotora
│       ├── new-event/page.tsx    # /promoter/new-event → Crear evento (5 pasos)
│       └── artists/
│           └── new/page.tsx      # /promoter/artists/new → Crear artista (4 pasos)
│
├── components/
│   ├── dashboard/
│   │   ├── navbar.tsx            # Navbar fija, role-aware
│   │   ├── tier-card.tsx         # Tarjeta nivel/puntos usuario
│   │   ├── event-map.tsx         # Mapa leaflet con eventos
│   │   └── event-strip.tsx       # Tira horizontal de eventos
│   ├── promoter/
│   │   └── artists-section.tsx   # Gestión artistas promotora (CRUD)
│   ├── auth/
│   │   └── auth-modal.tsx        # Modal login/registro con selector de rol
│   └── ui/                       # Componentes base (shadcn + custom)
│       ├── button.tsx
│       ├── card.tsx
│       ├── progress.tsx
│       └── sparkles.tsx          # Animación sparkles SVG
│
├── lib/
│   ├── mock-data.ts              # Todos los tipos e interfaces + datos mock
│   └── auth-context.tsx          # Context: isLoggedIn, role, login, logout
│
└── docs/                         # Esta documentación
```

---

## Rutas y roles

| Ruta | Acceso | Descripción |
|------|--------|-------------|
| `/` | Público | Homepage: flash deals + mapa |
| `/feed` | Usuario | Feed personalizado |
| `/discover` | Público | Búsqueda de eventos |
| `/events/[id]` | Público | Detalle evento |
| `/last-minute/[id]` | Público | Flash deal detalle |
| `/my-events` | Usuario | Historial de asistencia |
| `/my-events/[id]/review` | Usuario | Formulario valoración |
| `/promoter` | Promotora | Dashboard KPIs + gestión |
| `/promoter/new-event` | Promotora | Crear show — un solo formulario editorial con apartados colapsables (01 datos básicos, 02 recinto/aforo, ficha de venta pública con cartel, 04 rider técnico, 05 simulador P&L) y panel lateral "Vínculos"; recupera el borrador en curso en este navegador. Reenvía nombre/fecha/recinto a la ficha ya creada con `lib/promoter/listing-sync.ts` (el backend no lo hace). Plan de mejora y auditoría de vínculos: `docs/planning/PLAN_PRODUCCIONES.md` |
| `/promoter/productions` | Promotora | Listado unificado: cifras de cartera, segmentos Próximas/En venta/Pasadas/Todas y una tarjeta por concierto con carril de etapa, alertas y una acción primaria (resto en `[ … ]`); combina el Show con su Event (ventas, flash deal). `/promoter/shows` y `/promoter/events` redirigen aquí — siguen existiendo solo como alias |
| `/promoter/shows/[id]` | Promotora | Ficha de show: hold/confirm/abrir venta/…, simulador, bitácora |
| `/promoter/events/[id]/quote` | Promotora | Cotización del Event vinculado a una producción |
| `/promoter/venues` | Promotora | Listado de recintos reutilizables |
| `/promoter/venues/[id]` | Promotora | Ficha técnica: aforos, curfew, evacuación, licencia, carga/descarga |
| `/promoter/artists/new` | Promotora | Crear artista (multi-step) |

### Show, Venue y Event

Un `Show` (`lib/api/shows.ts`) es la producción operativa de un concierto:
recinto+aforo elegido, simulador de viabilidad (P&L, no persiste los
`costLineItems` — guardarlos en el formulario) y una máquina de estados
`BORRADOR → OPCION_HOLD → CONFIRMADO → EN_VENTA → EN_EJECUCION → FINALIZADO →
LIQUIDADO` (`CANCELADO` desde cualquier estado previo a `EN_EJECUCION`).

La ficha de venta pública (precio, aforo a la venta, género, ubicación,
descripción, cartel) ya **no** se rellena tras `open-sales` — se guarda en
cualquier momento antes de `EN_VENTA` con `setShowListingDraft` (`PUT
/api/v1/shows/{id}/listing`), que crea o actualiza el `Event` vinculado en
`DRAFT` (`show.linkedMarketplaceEventId`). `open-sales` ahora solo publica ese
`Event` ya existente — falla con 422 si el promotor no ha completado antes la
ficha. Editar la ficha después de creada sigue siendo posible desde
`/promoter/shows/[id]` (misma llamada) o directamente sobre el `Event` con
`PUT /api/v1/events/{id}` (`updateEvent` en `lib/api/events.ts`, patch parcial:
un campo omitido no se borra).

`Show` y `Event` siguen siendo dos aggregates separados en el backend (y dos
rutas de detalle separadas en el frontend) — eso no cambió. Lo que se unificó
fue la **vista de listado**: `/promoter/productions` sustituye a los antiguos
`/promoter/shows` y `/promoter/events` (ambos ahora redirigen ahí) con una
tarjeta por concierto que combina el estado del Show con el del Event
vinculado (ventas, flash deal) cuando existe. El menú lateral
(`components/promoter/promoter-shell.tsx`) tiene un único ítem "Producciones"
que además se marca activo en `/promoter/shows/*` y `/promoter/events/*` vía
`matchPrefixes`, porque esas fichas de detalle siguen viviendo en sus rutas
originales.

Un `Venue` (`lib/api/venues.ts`) es la ficha técnica del recinto (aforos
modulares, curfew, plan de evacuación, licencia, carga/descarga), registrada
una vez y reutilizada en varios shows como una foto fija (`show.venueBooking`)
— editar el recinto después no afecta a shows ya confirmados.

---

## Patrones de código

### Componentes de página
```tsx
"use client"   // siempre en páginas con interactividad
export default function XPage() { ... }
```

### Parámetros de ruta dinámica
```tsx
import { useParams } from "next/navigation"
const { id } = useParams<{ id: string }>()
```

### Formularios multi-step
```tsx
const [step, setStep] = useState(1)
const TOTAL_STEPS = 5
// Cada step renderiza su sección, back/next en pie
```
Sigue vigente en `/promoter/artists/new`.

### Formularios de apartados colapsables (sin pasos)
Alternativa cuando el usuario necesita ver todo el formulario a la vez en vez
de navegar paso a paso (`/promoter/new-event`): cada apartado es su propia
sección con `open`/`setOpen` local (mismo patrón que ya usaba
`SimulatorSection` en `/promoter/shows/[id]`) y se guarda de forma
independiente contra su propio endpoint — no hay "siguiente" ni validación
bloqueante entre apartados, solo un estado `disabled` mientras falte una
dependencia (p.ej. el recinto no se puede elegir hasta que el show tenga id).
No usa `components/ui/accordion.tsx` (shadcn) porque su dependencia
`@radix-ui/react-accordion` no está instalada en este proyecto — antes de
usar cualquier componente de `components/ui/`, comprobar que el paquete de
Radix que envuelve esté en `package.json`/`node_modules`, no solo que el
archivo exista.
```tsx
const [open, setOpen] = useState(true)
// <button onClick={() => setOpen(o => !o)}>{open ? "Ocultar" : "Mostrar"}</button>
// {open && <div>...</div>}
```

### Navegación programática
```tsx
import { useRouter } from "next/navigation"
const router = useRouter()
router.push("/feed")
```

### Image con fill (requiere padre con position relative + dimensiones)
```tsx
<div className="relative h-48 w-full">
  <Image src={url} alt={alt} fill className="object-cover grayscale" />
</div>
```

---

## Dependencias clave en package.json
```json
"next": "16.2.2",
"react": "^19",
"tailwindcss": "^4",
"lucide-react": "latest",
"next/font/google": "built-in"
```
