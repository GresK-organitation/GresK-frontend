# GresK — Arquitectura Frontend

Next.js 16 (App Router), React 19, TypeScript estricto y Tailwind 4. El mapa de carpetas está en el [README](../README.md);
aquí, las decisiones.

## Capas

```
app/ (rutas)  →  components/ (por dominio)  →  hooks/  →  lib/ (reglas)  →  lib/api/ (backend)
```

- Una página reúne datos y piezas. Si crece, sus partes van a `components/<dominio>/`.
- `components/ui/` no conoce la API ni el negocio.
- `lib/` no importa React, salvo los dos contextos (`auth-context.tsx`, `player-context.tsx`).
- Las reglas que se puedan equivocar (dinero, fechas, estados) van a `lib/<dominio>/` con su test al lado.

## Servidor o cliente

El access token vive en la memoria del navegador (`docs/AUTH.md`): el servidor de Next no puede pedir nada con sesión.

| Página | Dónde se pinta |
|---|---|
| Landing, `/tendencias`, contratos, riders y cartas de ADN compartidos | Servidor, con `publicRequest` |
| Todo lo que necesita sesión, incluidos `/perfil/[userId]` y `/tastemakers/[id]` | Cliente, con `authedFetch` o `request` |
| `/events/[id]`, `/last-minute/[id]` | Cliente: se ven sin cuenta, pero cambian según quién mira |

En una página de servidor, solo la pieza que necesita estado lleva `"use client"` (`landing-session.tsx`,
`share-card-button.tsx`).

## Datos en el cliente

- `useLoad(clave, pedir)` (`hooks/use-load.ts`) pide datos al montar o cuando cambia la clave, y devuelve
  `{ data, error, loading }`. Sustituye a `useEffect` + `useState`.
- Un estado que se calcula a partir de otro no se guarda: se deriva al pintar. Para empezar de cero al cambiar de elemento se
  usa `key`.
- Preferencias del navegador: `useLocalPref`. Lo que solo existe en el navegador espera a `useMounted`.

## Carga, errores y direcciones que no existen

`loading.tsx`, `error.tsx` y `not-found.tsx` están en la raíz, en `(fan)` y en `promoter/`, con las piezas de
`components/ui/page-states.tsx`. `global-error.tsx` cubre un fallo del propio layout. Un error al cargar datos se enseña en la
pantalla; `error.tsx` es para lo inesperado.

Las direcciones que cambiaron de sitio se redirigen en `MOVED` (`next.config.ts`).

## Imágenes

Siempre `next/image`. Quien las reduce es Cloudinary, no el servidor de Next: `lib/utils/image-loader.ts` pide cada foto al
ancho que hace falta. La única excepción es `AvatarImage` de Radix, que pinta su propio `<img>`.

## Peso y velocidad

- Lo que no se ve al entrar se descarga cuando hace falta: gráficos, mapa y el diálogo de entrada
  (`auth-modal.tsx` carga `auth-dialog.tsx` al abrirse).
- La sesión se pide al cargar el código (`auth-context.tsx`), y el navegador abre antes la conexión con la API (`app/layout.tsx`).
- Los enlaces fijos precargan las otras pantallas tres segundos después (`useLatePrefetch`), para no quitarle red a la actual.
- El único mapa es Mapbox. Pesa 1,7 MB sin comprimir y solo se descarga donde hay un mapa.

## Instalable (PWA)

`app/manifest.ts` y `public/sw.js` permiten instalar la app. El service worker solo guarda la página de «sin conexión»: no guarda
datos ni pantallas, para no enseñar entradas o precios viejos.

## Tests

| Qué | Dónde |
|---|---|
| Reglas y cliente de la API | `lib/**/*.test.ts`, junto al código. Mínimo del 70 % en CI |
| Formularios y componentes con lógica | `*.test.tsx`, con Testing Library y la API simulada |
| Recorridos completos, axe y ancho de móvil | `e2e/` |

---

## Rutas y roles

| Ruta | Acceso | Descripción |
|------|--------|-------------|
| `/` | Público | Landing para promotoras |
| `/feed` | Usuario | Inicio: su gente y lo que se cuenta |
| `/explora`, `/descubre` | Usuario | Recorrido diario y buscador de artistas |
| `/my-tickets` | Usuario | Mi Noche: entradas y qué hacer esta semana |
| `/events/[id]` | Público | Detalle evento |
| `/last-minute/[id]` | Público | Oferta de última hora |
| `/my-events` | Usuario | Historial de asistencia |
| `/my-events/[id]/review` | Usuario | Formulario valoración |
| `/promoter` | Promotora | Dashboard KPIs + gestión |
| `/promoter/new-event` | Promotora | Crear show — un solo formulario editorial con apartados colapsables (01 datos básicos, 02 recinto/aforo, ficha de venta pública con cartel, 04 rider técnico, 05 simulador P&L) y panel lateral "Vínculos"; recupera el borrador en curso en este navegador. Reenvía nombre/fecha/recinto a la ficha ya creada con `lib/promoter/listing-sync.ts` (el backend no lo hace). Plan de mejora y auditoría de vínculos: `docs/planning/PLAN_PRODUCCIONES.md` |
| `/promoter/productions` | Promotora | Listado unificado: cifras de cartera, segmentos Próximas/En venta/Pasadas/Todas y una tarjeta por concierto con carril de etapa, alertas y una acción primaria (resto en `[ … ]`); combina el Show con su Event (ventas, flash deal). `/promoter/shows` y `/promoter/events` redirigen aquí |
| `/promoter/shows/[id]` | Promotora | Ficha de show: hold/confirm/abrir venta/…, simulador, bitácora |
| `/promoter/events/[id]/quote` | Promotora | Cotización del Event vinculado a una producción |
| `/promoter/venues` | Promotora | Listado de recintos reutilizables |
| `/promoter/venues/[id]` | Promotora | Ficha técnica: aforos, curfew, evacuación, licencia, carga/descarga |
| `/promoter/artists/new` | Promotora | Crear artista (multi-step) |

### Show, Venue y Event

Un `Show` (`lib/api/show.ts`) es la producción operativa de un concierto:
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
`PUT /api/v1/events/{id}` (`updateEvent` en `lib/api/event.ts`, patch parcial:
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

Un `Venue` (`lib/api/venue.ts`) es la ficha técnica del recinto (aforos
modulares, curfew, plan de evacuación, licencia, carga/descarga), registrada
una vez y reutilizada en varios shows como una foto fija (`show.venueBooking`)
— editar el recinto después no afecta a shows ya confirmados.

---

## Patrones de código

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
```tsx
const [open, setOpen] = useState(true)
// <button onClick={() => setOpen(o => !o)}>{open ? "Ocultar" : "Mostrar"}</button>
// {open && <div>...</div>}
```
