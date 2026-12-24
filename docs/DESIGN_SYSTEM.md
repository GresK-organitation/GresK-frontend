# GresK — Design System

## Filosofía: Hybrid Luminoso
Fondo blanco puro + tipografía bold negra + imágenes en escala de grises.
Sin colores de acento. Minimalista, legible, alta jerarquía visual.

---

## Editorial (Inicio, Perfil y Explora)

Lenguaje "Brutalismo Editorial / Digital Swiss Style" usado en `/feed`, `/perfil/*`, `/explora` y `/descubre`
(`components/ui/editorial.tsx`). **Sustituye a "Hybrid Luminoso" en esas rutas**; el resto
de la app sigue con las reglas de abajo hasta que se migre.

- Fondo `bg-[#F4F1EA]`, superficies `bg-white`, bloque inverso `bg-black`.
- Único acento `#FF3B00` (índices `01 /`, `//`, hover, etiqueta de tier). Sin radios.
- Bordes `border border-black` (tarjetas) y `border-b-2 border-black` (cabeceras).
- Títulos `font-sans font-black uppercase`; metadatos/botones `font-mono text-[10px]–xs uppercase tracking-widest` con `[ CORCHETES ]`, `->`, `// NOMBRE`.
- Primitivas: `EditorialShell`, `EditorialPageTitle`, `EditorialBackLink`, `SectionHeading`, `EmptyBlock`, `SkeletonBlock`, `editorialTabClass`, `EDITORIAL_BTN(_INVERSE)`, `EDITORIAL_INPUT`.
- **Explora = un recorrido hacia abajo** (`app/(fan)/explora/page.tsx` → `components/fan/explora/explora-view.tsx`), columna `max-w-md`, sin preguntas previas ni botones de filtro. Cabecera que se va al deslizar (`Explora` y buscar → `/descubre`). Orden: artista del día (`FeedCard` `hero`, rota cada día), `Tocan (cerca) esta semana` (carteles con `ciudad · cambiar`, `usar mi ubicación` y `mapa`), dos artistas, `Lo que mejor suena en directo` (mejor valorados, mínimo 3 reseñas, enlace a `/tendencias`), dos artistas, `Recién llegados`, `Alguien estuvo allí` (una reseña; solo con sesión), `Salas con vida`, más artistas alternando tarjetas altas y cortas, y `Eso es todo por hoy`. El pulso (`components/fan/explora/pulse.tsx`) usa solo datos reales, con ventana de 30 días y, si no hay, de un año; un bloque sin datos no se pinta. Inicio ya no lo muestra. Cada tarjeta dice por qué está ahí y lleva guardar y escuchar abajo a la derecha. La ubicación solo se pide al tocar el botón. Al volver de una ficha se conserva la posición (caché de 10 min en `use-explora-data.ts`). Los guardados se ven en Perfil (`components/fan/profile/saved-artists.tsx`) y siguen en `hooks/use-discovery-log.ts`. Tocar la pestaña activa vuelve arriba. Escuchar abre el mini reproductor global (`components/fan/player/mini-player.tsx` + `lib/player-context.tsx`, montado en `app/layout.tsx`): fijo abajo, sobre la barra de pestañas, con el reproductor compacto de Spotify; sigue al cambiar de pantalla y `TicketPill` sube para no quedar tapada. Datos de presentación: cada promotora edita en la pestaña `Explora` de la ficha del artista (`artist-explore-panel.tsx`, `/api/v1/artists/{id}/explore-profile`, tabla `artist_explore_profile`) la visibilidad, la ciudad, hasta 3 etiquetas de estilo (sustituyen a los géneros en la tarjeta) y hasta 2 `Suena a`. El feed usa `sort=FEED` (primero quien tiene concierto, luego recién llegados y rotación diaria). Pendiente (alta de grupos: `docs/planning/PLAN_ALTA_GRUPOS.md`): `docs/planning/PLAN_EXPLORA.md`.
- **Inicio = tu gente y lo que se cuenta** (`app/(fan)/feed/page.tsx` → `components/fan/inicio/`), columna `max-w-md`, sin filtros. Orden: historias (`stories.tsx`: reseñas y fotos/vídeos públicos del diario de los últimos 30 días; tocar avanza, deslizar abajo cierra; las fotos de otros se pueden reportar), recuadros deslizables (`hero-carousel.tsx`), portada `Se cuenta`, y feed de reseñas agrupadas por concierto, creadores y noticias de tres en tres (`model.ts`), con `Ya estás al día` y `Eso es todo`. Las fotos de las historias van en color. Plan: `docs/planning/PLAN_INICIO.md`.
- **Mi Noche** (`app/(fan)/my-tickets/page.tsx` → `components/fan/night/night-view.tsx`), columna `max-w-xl`: **línea de tiempo de la semana**, no un feed de tarjetas. Orden: cabecera `MI NOCHE` + fecha, `AfterEventCard` (tras el evento), QR del día (`TicketQrCards`, ≤ 6 h o mismo día), buscador, **Última hora** (`last-minute.tsx`: sin ofertas no se pinta; con una, fila compacta; con varias, carrusel con la siguiente asomando; ordenadas por lo que encaja contigo; `[ COMPRAR -> ]` abre la ficha), fila `MIS ENTRADAS · n`, **Tu semana** (`your-week.tsx`: frase "El sábado es tu noche" + cifras, tira de 7 días con marcas naranja = tu entrada, negro = oferta, borde = para ti, y lo destacado de hasta 3 noches; empieza recogida el día de concierto) y la línea continua de las 7 noches (`night-timeline.tsx`, cabeceras `// HOY · MAR 1 DIC`, marcador `AHORA`, huecos `· · · n h sin eventos`, `[ VER TODO LO QUE VIENE -> ]` al final). Tocar un día de la tira salta a esa noche. **No hay barras fijas nuevas abajo** (ese hueco es del mini reproductor y de `TicketPill`): al pasar "Tu semana" aparece bajo la `Navbar` una cabecera compacta `MI NOCHE · SÁB 5 ▾` con buscar; tocar la noche abre `NightSheet` (hoja desde abajo con las 7 noches y `[ VER TODO LO QUE VIENE ]`). Tocar otra vez la pestaña vuelve arriba. Los datos y motivos salen de `use-night-plan.ts`: "Para ti · …" se da por cercanía a tu concierto de esa noche (≤ 1,5 km: `antes de tu concierto` / `y después`), artista descubierto en Explora (`lo descubriste`), género de tu perfil (`te gusta el jazz`) o la recomendación del dashboard; las ofertas salen de `/events/last-minute` con descuento. Etiquetas de fila: `TU ENTRADA` (nodo naranja), `ÚLTIMA HORA · −45%` (nodo negro, `Empieza en X · quedan n` si falta < 24 h), `PARA TI · motivo` (nodo blanco), `EN CURSO`. El buscador **en lenguaje natural** (`lib/utils/night-query.ts`) ya no tiene botones de ejemplo: el texto gris rota (`PLACEHOLDER_QUERIES`) y al tocarlo salen sugerencias con tus géneros, búsquedas recientes (`localStorage`, 3) y un ejemplo de cómo se le habla; mientras se busca, los resultados (`night-results.tsx`, `ENTENDIDO: [ROCK] …`, `[ CARGAR MÁS ]`, `[ LIMPIAR ]`) sustituyen a todo lo de debajo. Tocar una fila la despliega (foto, géneros, `[ VER EVENTO ]`). Una "noche" va de 06:00 a 06:00 (`lib/utils/night.ts`). Los `h2` de estos componentes llevan tamaños con `!` porque `globals.css` fija el tamaño de los títulos. `AfterEventCard`: `¿QUÉ TAL ESTUVO?`, `[ VALORAR AHORA ]` (+50 pts) y sello del pasaporte si hubo check-in. `TicketPill` es el atajo global a la entrada del día.
- **Fichas de evento** (`app/(fan)/events/[id]/page.tsx` → `components/fan/events/`): **una dirección, dos fichas**. `hasEnded` (`lib/events/sheet.ts`: estado `FINISHED` o más de 8 h desde el inicio) elige. **Antes** (`event-before.tsx`): portada con `Faltan N días`, título, fecha larga en hora local y bloque de compra visible sin deslizar (precio, `Quedan n`, barra vendida, `[ Comprar entrada ]`); después `De qué va`, `Quién toca` (nota en directo y escuchar), `Así es X en directo`, `Cómo llegar` y `Pide una canción` (abierta aunque nadie haya pedido nada). Al taparse el botón, barra negra compacta **arriba** bajo la `Navbar`, nunca abajo. Estados del bloque (`saleState`): a la venta (con oferta: precio tachado y `Acaba en…`), `Vas a ir`, `Agotado`, `Cancelado`, `Ya ha empezado` (la venta se cierra a la hora de inicio), `Aún no a la venta`. Tras comprar, `/my-tickets/[id]` avisa `Pago simulado (demo)` si el servidor responde `paymentMode: SIMULATED`. Iniciar sesión desde aquí no saca de la ficha (`AuthModal stay`). **Después** (`event-after.tsx`): cabecera negra con la nota global gigante y el reparto 5→1 (cuentan solo asistencias verificadas, salvo que no haya), franja naranja `Tú estuviste`, `Tu noche` (negro = tu nota, marca naranja = media), `Fotos de la noche` (las tuyas y las de quien sigues, `GET /journal/events/{id}`; nunca de desconocidos), `Lo que dice la gente` (primero quien sigues, luego más votadas) y `Vuelve a verlo`. Sin haber ido, la misma ficha sin franja ni `Tu noche`. `/my-events/recap/[eventId]` redirige aquí y `/my-events/[ticketId]/review` sirve para valorar y para editar.
- **Panel de promotora** (en migración): `PromoterShell` (sidebar negra en mono `uppercase`, ítem activo `bg-white text-black`, hover `#FF3B00`; topbar crema con `border-b-2 border-black`; `SidebarInset` en `#F4F1EA`) y el dashboard `/promoter` ya usan este lenguaje. Primitivas propias en `editorial.tsx`: `PromoterPage` (contenedor `max-w-6xl`, sin `Navbar` de usuario) y `EDITORIAL_CARD` (`border border-black bg-white`). `PromoterCalendar` también: cabecera de días negra, hoy en `#FF3B00`, y los tipos de agenda se distinguen sin colores nuevos (Tarea = negro sólido, Cita = borde negro, Recordatorio = borde/texto `#FF3B00`). `/promoter/productions` (incluido su control de precio) y `/promoter/new-event` (apartados `01 /` colapsables, panel sticky `// VÍNCULOS` con círculos naranja = obligatorio pendiente, gris = opcional) también, igual que `/promoter/finance` y sus subpáginas (`settlements`, `settlements/[id]`, `[eventId]` y el modal de nueva liquidación). Estados sin colores nuevos: pagada = negro sólido, en curso = borde negro, anulada/cancelada/disputada/negativo = `#FF3B00`. Los modales de coste y facturas (`cost-line-modal`, `invoice-modal`, `supplier-invoice-modal`) también: caja `border-2 border-black` sin radios ni sombra, inputs `border border-black` en mono, envío `[ … ]` negro con hover `#FF3B00`, avisos en `#FF3B00`. `/promoter/artists` (listado + `ArtistsSection`) también junto con los cinco paneles de la ficha expandible (`artist-epk-panel`, `artist-roster-panel`, `artist-band-members-panel`, `artist-tour-history-panel`, `artist-traction-panel`), y `/promoter/artists/new` (formulario de apartados colapsables). `/promoter/venues`, `/promoter/venues/[id]` y `venue-search-create` también (estados de booking: Opción 1 = naranja con borde, Opción 2 = borde negro, Confirmado = negro, Cancelado = naranja sólido). `/promoter/bookings` (listado en columnas por estado, `gantt` y `[id]`) y `create-hold-modal` también; en la vista por recinto las barras usan Opción 1 = naranja, Opción 2 = blanco con borde, Confirmado = negro, Cancelado = gris tenue. `/promoter/riders` y `/promoter/riders/new` también, junto con `stage-plot-editor`, `rider-line-item-card` y `rider-line-item-add-form`, y `/promoter/riders/[riderId]/edit` (editor único con apartados Técnico y Hospitalidad y guardado automático). `/promoter/contracts` (listado, `new` por pasos, `[id]` con pestañas, `clause-templates` y `document-templates`) también, con `contract-template-form`, `clause-template-modal`, `clause-template-picker-modal`, `payment-installments-panel` y `withholding-calculator`; los estilos de estado de contrato/sobre/firmante/versión (`lib/promoter/contract-status-styles.ts`) usan `editorialStatusBadge` (Firmado/Pagada = negro, Enviado/Entregado = borde negro, Borrador/Archivado = gris, Cancelado/Anulado/Rechazado = naranja). `/promoter/suppliers` (directorio, alta de proveedor y catálogo de precios) también. `/promoter/emails` (bandeja, `settings` de Gmail y `[id]` con borrador de respuesta) también; el error de procesamiento IA va en `#FF3B00`. `/promoter/integrations` (cuentas de calendario Google/Outlook; proveedores sin conectar = tarjeta de borde discontinuo) también. Para badges de estado semántico (severidad de documentos, contratos) usar `editorialStatusBadge(status)` de `editorial.tsx` en vez de `statusClasses(...).badge`. El resto de `/promoter/*` sigue con `BRUTAL_*` (`lib/promoter/brutal.ts`) hasta migrarse. "Requiere atención" usa `#FF3B00`, no ámbar.
- **Landing `/` = página de validación para promotoras** (`app/page.tsx`): lenguaje editorial, cabecera propia (no `Navbar`), capturas reales del panel en `public/landing/` (sin `grayscale`: son la interfaz tal cual) y encuesta (`components/landing/landing-survey.tsx` → `POST /api/landing-survey`, guarda en `data/landing-survey.jsonl` y la envía a Google Sheets vía `LANDING_SURVEY_WEBHOOK_URL`: `docs/LANDING_SURVEY_SHEETS.md`; `?ref=` identifica a cada promotora). El recorrido de un show es una pantalla que se va pasando (`components/landing/show-journey.tsx`: fases Contrato, Rider, Producción, Liquidación y «Y mucho más»; Contrato y Rider con listado, crear y detalle; pestañas `role="tablist"`, ←/→, Anterior/Siguiente recorre todas las pantallas). Opciones de fecha y Modo evento no se enseñan aún (solo «En camino»). Vídeo y enlace de llamada en `LANDING_CONFIG`.
- Avatares e imágenes siguen `grayscale object-cover`.
- **Perfil = "Tu Cartel"** (`app/(fan)/perfil/page.tsx`, eje del *rastro*). `/perfil` es solo el cartel (`components/fan/profile/poster/profile-poster.tsx`): cinta `// CARTEL · año` con `[ AJUSTES ]`, foto cuadrada en grises + nombre (sin "FEST"), sello de nivel inclinado y `N seguidores · N siguiendo`, franja `EVENTOS -> / MEDIA / PUNTOS`, progreso de nivel con borde perforado, franja naranja `[ N POR VALORAR ]` solo si hay pendientes, `// MÁS VISTOS` (cabezas de cartel por tamaño, segunda línea, letra pequeña; `✱` = descubierto en Explora) y barra de géneros. Esquina `↻` y `[ DAR LA VUELTA ]` abren el **reverso** (`?tab=adn|pasaporte`): solo ADN y Pasaporte con swipe (`profile-swipe-tabs.tsx`: pestañas tocables, teclado ←/→, paneles montados al visitarlos; `/perfil/adn` y `/perfil/pasaporte` redirigen). Bajo el cartel, `Guardados` (artistas guardados en Explora; sin ninguno no se pinta). Edición, géneros y privacidad viven en `ProfileSettingsSheet` (`[ AJUSTES ]`). `SharePosterButton` exporta un PNG 1080×1350 (`lib/profile/poster-canvas.ts`, Canvas 2D; foto con CORS anónimo en grises, iniciales si falla; sin salas ni ciudades). **Tu año en noches** (`year-in-nights.tsx` + `year-grid.tsx`, selector `‹ 2026 ›`, accesos al diario) vive arriba de `/my-events`. `/my-events` ("Mis eventos", dentro de Perfil) es editorial: `EditorialShell` + `[ <- PERFIL ]`, secciones `01 Resumen` (rejilla `gap-px` de stats/insights), `02 Tu año en noches`, `03 Historial de asistencia` (solo conciertos ya empezados, por meses; filtros y orden con `editorialTabClass`, `Por valorar (n)`; toda la tarjeta abre la ficha del concierto, y sin valorar enseña `?` y `Valorar, +50 puntos`) y `04 Salas visitadas`.

---

## Accesibilidad (toda la app)

El objetivo es WCAG 2.1 AA. Lo vigilan ESLint (`jsx-a11y`) y axe en los recorridos e2e.

- **Naranja en texto pequeño:** `#FF3B00` no llega a 4,5:1 sobre blanco ni crema. Ahí se usa `#c42e00`. El `#FF3B00` queda para fondos, títulos grandes, iconos y texto sobre negro.
- **Sobre fondo `#FF3B00` el texto es negro**, no blanco.
- **Texto secundario:** `text-black/60` como mínimo sobre blanco o crema. No se baja la opacidad de un bloque con texto: para «inactivo» se usa borde discontinuo.
- **Foco:** contorno negro con anillo blanco, definido en `globals.css`. No se quita con `outline-none` sin poner otro.
- **Campos:** cada uno con su `<label>` o `aria-label`. El texto de ejemplo no es una etiqueta.
- **Botones de solo icono:** `aria-label`. Si el botón tiene texto, el nombre accesible empieza por ese texto o lo contiene.
- **Modales:** `components/ui/modal-a11y.tsx` les da foco, Tab atrapado y Esc, en el panel y en la app de fan.
- **Movimiento:** con `prefers-reduced-motion` no hay animaciones.

---

## Panel de promotora: piel y reglas (2026-11-25)

`PromoterShell` marca su contenedor con `data-promoter-ui` y `app/globals.css` aplica ahí una **piel** (bloque "PIEL DEL PANEL DE PROMOTORA") sobre las primitivas de `components/ui/editorial.tsx`, que llevan clases marcadoras (`editorial-btn`, `editorial-btn-inverse`, `editorial-tab`, `editorial-title`, `editorial-brand`, `editorial-section-title`, `editorial-empty-title`, `editorial-badge`, `editorial-eyebrow`). La app de usuario (`/feed`, `/perfil`, `/explora`…) no la recibe y sigue como está.

Reglas:

- **Mono en mayúsculas solo para metadatos y estados**: eyebrows, etiquetas de grupo del menú, badges, cifras pequeñas. **Menú, títulos y botones en sans normal** (mayúscula inicial). El título ya no lleva `GRESK //`: la marca está en el menú.
- **Botones**: primario negro relleno (`EDITORIAL_BTN_INVERSE`), secundario con borde (`EDITORIAL_BTN`), terciario texto con subrayado. Los corchetes `[ … ]` ya no se usan en botones; quedan solo como marca de estado (`[ ! ]`, `[ ✓ ]`). La flecha es `→` / `←`.
- **Naranja `#FF3B00` = requiere atención**. El hover de los botones primarios es gris oscuro, no naranja.
- **Legibilidad**: texto secundario al 65 % de opacidad como mínimo y etiquetas de 11 px como mínimo.
- **Foco visible** (`outline` negro de 2 px) en enlaces, botones y campos.
- **Cabecera de página**: `EditorialPageTitle` con `title`, `description` (una frase que dice para qué sirve la pantalla), `help` (`<HelpTip term="…" />`) y `action` (un botón principal).
- **Ayuda en el momento justo**: `components/ui/help-tip.tsx` + `lib/glossary.ts`. Cada término técnico (opción, rider, liquidación, Bring Them, ficha pública…) tiene una definición de una frase. Se usa un `?` junto al título o al término; se abre al pasar el cursor, y con clic/teclado queda fija (nunca solo hover).
- **Navegación por tareas** (`promoter-shell.tsx`): Inicio · Producir (Producciones, Reservas de fecha, Calendario, Modo evento) · Gente (Artistas, Directorio, Bring Them) · Papeleo (Contratos, Riders, Emails, Sin asignar) · Dinero (Finanzas). Integraciones y cerrar sesión están en el menú de cuenta. `+ Crear` (producción, contrato, tarea, artista) está en la barra superior.
- **Lenguaje**: "Opción" (antes "Hold") para la reserva provisional de una fecha; "Reservas de fecha" (antes "Bookings").
- **Accesibilidad**: "Saltar al contenido" al empezar la página; los modales (cuadro sobre fondo `fixed inset-0 bg-black/…`) reciben diálogo, foco, Tab atrapado y Esc de `ModalA11y`, sin repetir lógica; un modal que ya declara `role="dialog"` se gestiona solo. Texto secundario mínimo `text-black/60` sobre crema (contraste ≥ 4,5:1); no usar menos, ni `text-gray-400` o más claro, para texto.
- **Teclado**: `⌘K` / `Ctrl+K` o `/` abren la paleta (buscar y ejecutar acciones), `C` crea, `N` nueva tarea, `?` lista los atajos (`SHORTCUTS` en `promoter-commands.tsx`). Cualquier atajo nuevo se añade a esa lista para que la ayuda no se quede atrás.
- **Vistas guardadas**: `SavedViews` en las listas con filtros; atajos ya preparados más los que guarda cada promotora.
- **Avisos**: `lib/toast.ts` + `EditorialToaster` (sin dependencias); `toast.error(...)` para acciones que fallan.
- **Gastos y cierre** (`components/promoter/show/expenses/`): el registro de gastos vive en la ficha de cada producción (`?tab=gastos`, `?tab=cierre`; `?tab=pagos` sigue valiendo) y Finanzas enlaza ahí. Cada gasto avisa una sola vez y los avisos repetidos se agrupan (`lib/promoter/expenses.ts`). Estados: `FALTA FACTURA`, `POR REVISAR`, `APROBADO`, `PAGADO`. El caché sale del contrato, no se apunta a mano. Coste siempre sin IVA; pagado y por pagar, con impuestos.

## Paleta de colores (Hybrid Luminoso)

| Rol              | Valor Tailwind          | Hex       |
|------------------|-------------------------|-----------|
| Background       | `bg-white`              | #FFFFFF   |
| Foreground       | `text-black`            | #000000   |
| Surface          | `bg-gray-50`            | #F9FAFB   |
| Border           | `border-gray-200`       | #E5E7EB   |
| Text muted       | `text-gray-500`         | #6B7280   |
| Text subtle      | `text-gray-400`         | #9CA3AF   |
| Overlay dark     | `bg-black/90`           | —         |
| Badge primary    | `bg-black text-white`   | —         |

**Regla**: No usar colores de acento (rojo, amarillo, púrpura). Todo en escala de grises/negro.

---

## Tipografía

**Fuente**: Geist Sans (variable `--font-geist-sans`)

| Rol              | Clases Tailwind                                        |
|------------------|--------------------------------------------------------|
| Logo/marca       | `text-2xl font-black tracking-tighter`                 |
| Título hero      | `text-3xl md:text-4xl font-black`                      |
| Título sección   | `text-2xl font-black`                                  |
| Eyebrow label    | `text-xs font-bold uppercase tracking-widest`          |
| Eyebrow muted    | `text-[10px] font-bold uppercase tracking-widest text-gray-500` |
| Body             | `text-sm font-medium text-gray-500`                    |
| Badge/chip texto | `text-xs font-bold`                                    |
| Precio           | `text-base font-black` / `text-xl font-black`          |

---

## Espaciado y layout

- **Max width contenido**: `max-w-4xl` (feed, eventos detalle) / `max-w-7xl` (homepage)
- **Padding horizontal**: `px-4 md:px-8`
- **Padding top** (bajo navbar fija): `pt-24`
- **Padding bottom**: `pb-16`
- **Gap entre secciones**: `mb-12` / `mb-16`

---

## Componentes UI

### Cards
```
rounded-3xl border border-gray-200 bg-white
hover: hover:shadow-lg (transition-all)
padding interno: p-5 / p-6
```

### Pills / Badges
```
rounded-full bg-black px-3 py-1 text-xs font-bold text-white   ← primario
rounded-full border border-gray-200 bg-white px-3 py-1          ← secundario
rounded-full bg-white px-2.5 py-1 text-xs font-bold text-black  ← sobre imagen
```

### Botones
```
rounded-full bg-black text-white text-sm font-semibold hover:bg-gray-800   ← primario
rounded-full border border-gray-300 bg-white text-black hover:border-black  ← secundario
```

### Imágenes
**Siempre**: `className="object-cover grayscale"` — sin excepciones.

**Excepción de implementación**: los avatares vía `components/ui/avatar.tsx` (Radix `AvatarImage`) renderizan un `<img>` nativo, no `next/image` — ya establecido en `promoter-shell.tsx`. Mantener `object-cover grayscale` en `AvatarImage` igualmente.

### Nav row con icon badge
Fila de navegación tipo ajustes (usada en el hub de `/perfil`): badge circular `h-11 w-11 rounded-2xl`, por defecto `bg-black text-white`, a la izquierda de un bloque título+subtítulo, con `ChevronRight` a la derecha. Mismo tamaño de badge que `BadgeCard` en `passport-tab.tsx` (44px) — reutilizar ese tamaño en vez de inventar uno nuevo. El color del badge puede sustituirse por el `className` propio del dato que representa (p. ej. el nivel de pasaporte del usuario) siempre que se mantenga en escala de grises.
```
rounded-2xl bg-black text-white   ← badge por defecto
h-11 w-11                          ← tamaño (44px)
```

### Overlay en imágenes
```
bg-gradient-to-t from-black/90 via-black/30 to-transparent   ← hero
bg-gradient-to-t from-black/60 to-transparent                  ← cards pequeñas
```

---

## Animaciones

### Progress bar animada
```tsx
const [animatedPct, setAnimatedPct] = useState(0)
useEffect(() => {
  const t = setTimeout(() => setAnimatedPct(target), 120)
  return () => clearTimeout(t)
}, [target])
// En el div: style={{ width: `${animatedPct}%` }}
// Clase: transition-all duration-700 ease-out
```
**Variantes**: barra estándar `h-2` (usada en la mayoría de sitios).

### Empty states
Dos formas sancionadas, según el contexto:
- **Card completa + CTA**: para secciones vacías independientes que necesitan una acción (`EmptyBlock` de `editorial.tsx`, `components/fan/profile/music-dna-empty-state.tsx`).
- **Icono + texto en línea, sin CTA**: para mensajes vacíos dentro de contenido ya existente (p. ej. `components/fan/social/follow-list.tsx`, `components/fan/profile/passport-tab.tsx`): icono en badge circular `h-11 w-11 rounded-full bg-gray-200 text-gray-400` (o el icono suelto `text-gray-400` para casos más ligeros como el de cuenta privada) encima de un `<p>` centrado.

### Expand/collapse sin JS
```css
/* contenedor hijo con min-h-0 overflow-hidden */
/* contenedor padre con transition-[grid-template-rows] duration-300 */
grid-template-rows: 0fr  →  1fr
```

### Countdown (HH:MM:SS)
```tsx
useEffect(() => {
  const id = setInterval(() => { /* recalcular diff */ }, 1000)
  return () => clearInterval(id)
}, [])
```

---

## Navbar
- Fixed: `fixed top-0 left-0 right-0 z-50 h-16`
- Background: `bg-white/95 backdrop-blur-md`
- Border: `border-b border-gray-200`
- Logo: `text-2xl font-black tracking-tighter text-black`

---

## Componentes reutilizables clave

| Componente | Ruta | Uso |
|---|---|---|
| `Navbar` | `components/navigation/navbar.tsx` | Páginas de fans |
| `ArtistsSection` | `components/promoter/artists-section.tsx` | Panel promotora |
| `AuthModal` | `components/auth/auth-modal.tsx` | Login/registro |
| `PageError`, `PageNotFound` | `components/ui/page-states.tsx` | `error.tsx` y `not-found.tsx` |
