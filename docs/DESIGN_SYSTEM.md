# GresK — Sistema de diseño

Hay dos lenguajes. **El editorial es el de GresK**: todo lo nuevo se hace con él. El anterior, «Hybrid Luminoso», queda en las pantallas que aún no se han pasado.

| Lenguaje | Dónde |
|---|---|
| **Editorial** | Landing; Inicio, Explora, Descubre, Mi Noche, entradas, fichas de concierto, Perfil, Mis eventos y Tendencias; casi todo el panel de la promotora |
| **Hybrid Luminoso** | Diario, listas, creadores y buscar; registro y `/trabaja-con-nosotros`; administración; enlaces compartidos |
| **Brutal** (`lib/promoter/brutal.ts`) | Solo Bring Them y la cotización. No se usa en nada nuevo |

Qué enseña cada pantalla y en qué orden: [SCREENS.md](SCREENS.md).

## Editorial

Brutalismo editorial, estilo suizo: fondo crema, bordes negros, sin radios ni sombras, y un solo color.

| Qué | Cómo |
|---|---|
| Fondo, superficie, bloque inverso | `bg-[#F4F1EA]`, `bg-white`, `bg-black` |
| Acento | `#FF3B00`, y ninguno más |
| Bordes | `border border-black` en tarjetas; `border-b-2 border-black` en cabeceras; `border-2` en modales |
| Títulos | `font-sans font-black uppercase` |
| Metadatos | `font-mono text-[10px]`–`xs uppercase tracking-widest`, con `// NOMBRE` e índices `01 /` |
| Botones de la app de fan | Mono en mayúsculas, con `[ CORCHETES ]` y `->` |
| Fuentes | Geist Sans y Geist Mono (`app/layout.tsx`) |

`globals.css` fija el tamaño de los `h2`: para cambiarlo hace falta `!` en la clase.

### Piezas (`components/ui/editorial.tsx`)

| Pieza | Para qué |
|---|---|
| `EditorialShell` | Página de fan: fondo y ancho |
| `PromoterPage` | Página del panel: `max-w-6xl` |
| `EditorialPageTitle`, `EditorialBackLink`, `SectionHeading` | Cabecera, volver y título de apartado |
| `EmptyBlock`, `SkeletonBlock` | Sin datos y cargando |
| `EDITORIAL_BTN`, `EDITORIAL_BTN_INVERSE`, `EDITORIAL_INPUT`, `EDITORIAL_CARD`, `EDITORIAL_CHIP` | Clases de botón, campo, tarjeta y etiqueta |
| `editorialTabClass(activa)` | Pestañas y filtros |
| `editorialStatusBadge(estado)` | Etiqueta de estado |

### Estados, sin colores nuevos

| Significado | Aspecto | Ejemplos |
|---|---|---|
| `success` | Negro sólido | Firmado, pagada, confirmado |
| `info` | Borde negro | Enviado, en curso |
| `warning` | Borde naranja | Opción 1, por caducar |
| `error` | Naranja sólido, texto negro | Cancelado, anulada, disputada |
| `neutral` | Gris | Borrador, archivado |

En la agenda: tarea, negro sólido; cita, borde negro; recordatorio, naranja.

## Panel de la promotora

`PromoterShell` marca su contenedor con `data-promoter-ui`, y `app/globals.css` aplica ahí una piel más sobria sobre las mismas piezas (clases `editorial-*`). La app de fan no la recibe.

- **Mono en mayúsculas solo para metadatos y estados.** Menú, títulos y botones, en sans y con mayúscula inicial.
- **Botones:** principal, negro (`EDITORIAL_BTN_INVERSE`); secundario, con borde (`EDITORIAL_BTN`); terciario, texto subrayado. Flechas `→` y `←`, sin corchetes.
- **El naranja significa «requiere atención».** El botón principal se pone gris oscuro al pasar por encima, no naranja.
- **Cabecera de página:** `EditorialPageTitle` con `title`, `description` (para qué sirve la pantalla), `help` y `action` (un solo botón principal).
- **Ayuda:** `<HelpTip term="…" />` junto a un término técnico, con su definición de una frase en `lib/glossary.ts`. Se abre al pasar el cursor y se queda fija con clic o teclado.
- **Menú por tareas** (`promoter-shell.tsx`): Inicio, Producir, Gente, Papeleo y Dinero. `+ Crear` está arriba; integraciones y salir, en el menú de cuenta.
- **Palabras:** «Opción», no «hold»; «Reservas de fecha», no «bookings».
- **Atajos:** `⌘K` o `Ctrl+K` y `/` buscan, `C` crea, `N` es nueva tarea y `?` los enseña. Uno nuevo se añade a `SHORTCUTS` (`promoter-commands.tsx`).
- **Listas con filtros:** `SavedViews` guarda combinaciones.
- **Avisos:** `toast.error(…)` de `lib/toast.ts` cuando falla una acción.
- **Formularios largos:** apartados que se abren y cierran, cada uno con su estado, en vez de pasos. Los pasos quedan para el registro.

## Accesibilidad

El objetivo es WCAG 2.1 AA. Lo vigilan ESLint (`jsx-a11y`) y axe en los recorridos e2e.

- **Naranja en texto pequeño:** `#FF3B00` no llega a 4,5:1 sobre blanco ni crema. Ahí se usa `#c42e00`. El `#FF3B00` queda para fondos, títulos grandes, iconos y texto sobre negro.
- **Sobre fondo `#FF3B00` el texto es negro**, no blanco.
- **Texto secundario:** `text-black/60` o `text-gray-600` como mínimo. No se baja la opacidad de un bloque con texto: para «inactivo» se usa borde discontinuo.
- **Foco:** contorno negro con anillo blanco, en `globals.css`. No se quita con `outline-none` sin poner otro.
- **Campos:** cada uno con su `<label>` o `aria-label`. El texto de ejemplo no es una etiqueta.
- **Botones de solo icono:** `aria-label`. Si el botón tiene texto, el nombre accesible lo contiene.
- **Modales:** `components/ui/modal-a11y.tsx` da foco, Tab atrapado y Esc a cualquier cuadro sobre fondo `fixed inset-0 bg-black/…`. El que ya declara `role="dialog"` se gestiona solo.
- **Panel:** empieza con «Saltar al contenido».
- **Movimiento:** con `prefers-reduced-motion` no hay animaciones.

## Imágenes

En blanco y negro: `className="object-cover grayscale"`. Las excepciones son las fotos de las historias y las capturas de la landing. Siempre con `next/image`, salvo `AvatarImage` de Radix, que pinta su
propio `<img>`. Cómo se reducen: [ARCHITECTURE.md](ARCHITECTURE.md#imágenes).

Texto sobre una foto: `bg-gradient-to-t from-black/90 via-black/30 to-transparent`.

## Hybrid Luminoso

Fondo blanco, negro y grises, esquinas redondeadas. Solo para retocar pantallas que ya lo usan.

| Qué | Clases |
|---|---|
| Tarjeta | `rounded-3xl border border-gray-200 bg-white p-5`, con `hover:shadow-lg` |
| Etiqueta | `rounded-full bg-black px-3 py-1 text-xs font-bold text-white` |
| Botón principal | `rounded-full bg-black text-white text-sm font-semibold hover:bg-gray-800` |
| Botón secundario | `rounded-full border border-gray-300 bg-white text-black hover:border-black` |
| Título | `text-3xl md:text-4xl font-black` |
| Texto y etiqueta superior | `text-sm font-medium text-gray-600`; `text-xs font-bold uppercase tracking-widest` |
| Página de fan (sin barra arriba, con pestañas abajo) | `pt-6 pb-32 px-4 md:px-8` |

Algunos estados llevan todavía verde, rojo o azul (el contrato compartido, por ejemplo). Desaparecen al pasar la pantalla al lenguaje editorial.

## Componentes que se reutilizan

| Componente | Ruta |
|---|---|
| `MobileTabBar` (fan), `BackToPanel` (panel desde una pantalla de fan), `Navbar` (administración) | `components/navigation/` |
| `TicketPoster`, `TicketDetails`, `Perforation` | `components/fan/tickets/ticket-parts.tsx` |
| `AuthModal` | `components/auth/auth-modal.tsx` |
| `PageError`, `PageNotFound` | `components/ui/page-states.tsx` |
| `Dialog`, `Sheet`, `DropdownMenu`, `Tabs`, `Tooltip` | `components/ui/`, sobre Radix |
| `HelpTip`, `EditorialPhoto`, `EditorialToaster` | `components/ui/` |
| `ListToolbar`, `SavedViews`, `SectionTabs` | `components/promoter/` |
