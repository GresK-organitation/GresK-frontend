# GresK — Pantallas

Qué enseña cada pantalla con comportamiento propio, en qué orden y por qué. El aspecto está en [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md); las rutas, en
[ARCHITECTURE.md](ARCHITECTURE.md#rutas).

## Fan

**No hay barra superior.** Se navega con las cuatro pestañas de abajo (`mobile-tab-bar.tsx`), en todos los anchos: barra negra y un bloque naranja que se desliza hasta la activa. Tocar la pestaña
activa vuelve arriba. Sin sesión, solo se abre Explora; las demás piden entrar. En `/journal/new` y `/journal/import` no salen, porque el formulario ya tiene su barra.

Quien entra desde el panel ve, en su lugar, `Volver al panel` arriba (`back-to-panel.tsx`).

### Inicio: tu gente y lo que se cuenta

`app/(fan)/feed/page.tsx` → `components/fan/inicio/`. Columna `max-w-md`, sin filtros. En este orden:

1. **Historias** (`stories.tsx`): reseñas y fotos o vídeos públicos del diario de los últimos 30 días, en color. Tocar avanza y deslizar abajo cierra. Las fotos de otros se
   pueden reportar.
2. **Recuadros deslizables** (`hero-carousel.tsx`) y portada `Se cuenta`.
3. **Feed** de reseñas agrupadas por concierto, creadores y noticias de tres en tres (`model.ts`), con `Ya estás al día` y `Eso es todo`.

Plan: `docs/planning/PLAN_INICIO.md`.

### Explora: un recorrido hacia abajo

`app/(fan)/explora/page.tsx` → `components/fan/explora/explora-view.tsx`. Columna `max-w-md`, sin preguntas previas ni botones de filtro. La cabecera se va al deslizar y su
lupa lleva a `/descubre`. En este orden:

1. Artista del día (`FeedCard` `hero`), que rota cada día.
2. `Tocan (cerca) esta semana`: carteles con `ciudad · cambiar`, `usar mi ubicación` y `mapa`. La ubicación solo se pide al tocar el botón.
3. Dos artistas y `Lo que mejor suena en directo`: los mejor valorados, con 3 reseñas como mínimo y enlace a `/tendencias`.
4. Dos artistas, `Recién llegados`, `Alguien estuvo allí` (una reseña, solo con sesión) y `Salas con vida`.
5. Más artistas, alternando tarjetas altas y cortas, hasta `Eso es todo por hoy`.

- Los bloques entre artistas (`pulse.tsx`) usan datos reales de los últimos 30 días y, si no hay, del último año. **Un bloque sin datos no se pinta.**
- Cada tarjeta dice por qué está ahí y lleva guardar y escuchar abajo a la derecha.
- El orden lo da el backend con `sort=FEED`: primero quien tiene concierto, luego recién llegados y rotación diaria.
- Al volver de una ficha se conserva la posición: caché de 10 minutos en `use-explora-data.ts`.
- Lo guardado se ve en Perfil (`saved-artists.tsx`) y vive en `hooks/use-discovery-log.ts`.
- Lo que se enseña de cada artista lo edita su promotora (`artist-explore-panel.tsx`): visibilidad, ciudad, hasta 3 etiquetas de estilo y hasta 2 `Suena a`.

Planes: `docs/planning/PLAN_EXPLORA.md` y `PLAN_ALTA_GRUPOS.md`.

### Mini reproductor

`components/fan/player/mini-player.tsx` y `lib/player-context.tsx`, montados en `app/(fan)/layout.tsx`. Escuchar lo abre fijo abajo, sobre las pestañas, con el reproductor compacto
de Spotify. Sigue al cambiar de pantalla, y `TicketPill` (el atajo a la entrada del día) sube para no quedar tapado. **No se añaden más barras fijas abajo.**

### Mi Noche: la línea de tiempo de la semana

`app/(fan)/my-tickets/page.tsx` → `components/fan/night/night-view.tsx`. Columna `max-w-xl`. En este orden:

1. `AfterEventCard`, tras un concierto: valorarlo (+50 puntos) y el sello del pasaporte si se escaneó la entrada.
2. QR del día (`TicketQrCards`), si faltan 6 horas o menos o es el mismo día.
3. Buscador.
4. **Última hora** (`last-minute.tsx`): sin ofertas no se pinta; con una, fila compacta; con varias, carrusel ordenado por lo que encaja contigo.
5. `MIS ENTRADAS · n`.
6. **Tu semana** (`your-week.tsx`): una frase, cifras y tira de 7 días. Naranja es tu entrada, negro es oferta y borde es «para ti». Tocar un día salta a esa noche. El día de
   concierto empieza recogida.
7. **Las 7 noches** (`night-timeline.tsx`), en una línea continua con el marcador `AHORA` y los huecos sin eventos.

- Una noche va de 06:00 a 06:00 (`lib/utils/night.ts`).
- Al pasar «Tu semana» aparece arriba una cabecera compacta. Tocar la noche abre `NightSheet`, con las 7.
- **Por qué sale algo** (`use-night-plan.ts`): está a 1,5 km o menos de tu concierto de esa noche, lo descubriste en Explora, es de un género de tu perfil o lo recomienda el
  backend. Las ofertas salen de `/events/last-minute`.
- **El buscador entiende frases** (`lib/utils/night-query.ts`). Al tocarlo propone tus géneros, tus tres últimas búsquedas (`localStorage`) y un ejemplo. Los resultados
  (`night-results.tsx`) sustituyen a todo lo de debajo y enseñan qué se ha entendido.

### La entrada

`/my-tickets/[id]`: cartel con el título, el QR entero sin deslizar y, tras la línea de corte, fecha, hora y recinto. El QR se enseña aunque falle la ficha del concierto. Compartir manda el
concierto, nunca la entrada. En `/my-tickets/entradas`, la próxima va en grande y las demás en pequeño; borde discontinuo es que ya no sirve para entrar.

### Ficha de un concierto: una dirección, dos fichas

`app/(fan)/events/[id]/page.tsx` → `components/fan/events/`. `hasEnded` (`lib/events/sheet.ts`: estado `FINISHED` o más de 8 horas desde el inicio) elige cuál.

**Antes** (`event-before.tsx`): portada, título, fecha en hora local y el bloque de compra a la vista sin deslizar. Después, de qué va, quién toca, cómo es en directo, cómo llegar y
`Pide una canción`. Al taparse el botón, una barra negra compacta **arriba**, nunca abajo.

- `saleState` decide el bloque: a la venta (con oferta, precio tachado y `Acaba en…`), `Vas a ir`, `Agotado`, `Cancelado`, `Ya ha empezado` o `Aún no a la venta`. La venta se
  cierra a la hora de inicio.
- **Venta anticipada:** mientras esté activa, el bloque dice qué nivel hace falta y cuántas plazas quedan. Al comprar se canjea sola (`lib/tickets/purchase.ts`).
- Si el servidor responde `paymentMode: SIMULATED`, la entrada avisa `Pago simulado (demo)`.
- Iniciar sesión desde aquí no saca de la ficha (`AuthModal stay`).

**Después** (`event-after.tsx`): la nota global y su reparto (solo asistencias verificadas, salvo que no haya), `Tú estuviste`, tu nota frente a la media, las fotos de la noche, lo que
dice la gente (primero quien sigues) y `Vuelve a verlo`. Las fotos son tuyas y de quien sigues, nunca de desconocidos.

`/my-events/[id]/review` sirve para valorar y para editar. Solo valora quien entró: sin la entrada escaneada, la pantalla lo explica.

### Perfil: tu cartel

`app/(fan)/perfil/page.tsx` → `components/fan/profile/poster/profile-poster.tsx`.

- **El cartel:** foto, nombre, sello de nivel, seguidores, `EVENTOS / MEDIA / PUNTOS`, progreso de nivel, franja naranja si hay algo por valorar, los artistas más vistos por tamaño (`✱` es
  descubierto en Explora) y tus géneros.
- **El reverso** (`?tab=adn|pasaporte`): ADN musical y pasaporte (`profile-swipe-tabs.tsx`), con el dedo, tocando o con ←/→.
- **Debajo:** `Guardados`, si hay, y los accesos a Diario, Listas y Creadores (`profile-shortcuts.tsx`).
- **Ajustes** (`ProfileSettingsSheet`): nombre, géneros, privacidad y cerrar sesión.
- **Compartir** (`SharePosterButton`): PNG de 1080×1350 hecho en el navegador (`lib/profile/poster-canvas.ts`), sin salas ni ciudades.

### Mis eventos

`/my-events`, dentro de Perfil: `01 Resumen`, `02 Tu año en noches` (`year-in-nights.tsx`, `year-grid.tsx`), `03 Historial de asistencia` (solo conciertos ya empezados, por meses) y
`04 Salas visitadas`.

## Promotora

### Producciones

`/promoter/productions` es **una tarjeta por concierto** que une la producción (`Show`) con su ficha de venta (`Event`): etapa, alertas, ventas y una acción principal; el resto, en `[ … ]`.
Las fichas siguen en `/promoter/shows/[id]` y `/promoter/events/[id]/quote`, y el menú marca «Producciones» en todas (`matchPrefixes`).

- **Estados:** `BORRADOR → OPCION_HOLD → CONFIRMADO → EN_VENTA → EN_EJECUCION → FINALIZADO → LIQUIDADO`, y `CANCELADO` desde cualquiera anterior a `EN_EJECUCION`.
  Cancelar cancela también el concierto y sus entradas, y antes de confirmar se avisa (`lib/promoter/cancel-warning.ts`).
- **La ficha de venta** se rellena en cualquier momento antes de vender, con `setShowListingDraft`. Abrir la venta solo publica esa ficha, y falla con 422 si no está.
- **El recinto** (`Venue`) se copia al reservarlo: cambiarlo después no afecta a las producciones que ya lo tienen.

### Nueva producción

`/promoter/new-event`: un solo formulario con apartados que se abren y cierran (datos, recinto y aforo, ficha pública, rider, viabilidad). Cada uno se guarda por su cuenta y solo está
bloqueado mientras le falte algo de otro. El panel `// VÍNCULOS` enseña qué falta: naranja es obligatorio y gris es opcional.

- Recupera el borrador a medias de este navegador.
- Al cambiar nombre, fecha o recinto los reenvía a la ficha pública (`lib/promoter/listing-sync.ts`): el backend no lo hace.

Plan: `docs/planning/PLAN_PRODUCCIONES.md`.

### Giras

`/promoter/tours` y `/promoter/tours/[id]` → `components/promoter/tours/`. Quién viaja, cómo llega y dónde duerme. La ficha tiene seis pestañas (`?tab=`): libro, fechas, grupo, viajes, hoteles
y contactos. Arriba, qué falta para salir (`tourGaps`), con enlace a su pestaña; una gira cerrada no avisa.

- **Las fechas salen de las reservas** del artista. El recinto se copia: si la reserva se cae, la pestaña lo avisa.
- **El libro de gira** se compone en el backend y solo trae los días con concierto. Los horarios son los de la hoja de ruta de cada reserva.
- **Las horas de los viajes son siempre de Madrid**, aunque el navegador esté en otra zona: es la que usa el libro para saber a qué día va cada trayecto.
- **Las necesidades de cada persona pueden ser datos de salud:** el formulario lo avisa y la lista solo dice cuántas hay.
- **Repartir automáticamente** respeta las preferencias. Si no caben, se reparte a mano, que avisa de quien había pedido no compartir pero lo permite.
- **La API guarda el grupo y los trayectos enteros.** `lib/promoter/tour-plan.ts` parte siempre de lo último guardado, y saca a la persona de sus trayectos y habitaciones antes de quitarla.
- **Equipo** (`/promoter/crew`): tour managers, técnicos y conductores, con sus documentos. Los músicos se editan en la ficha del artista.

### Finanzas y liquidaciones

`/promoter/finance` y `/promoter/finance/settlements` → `components/promoter/finance/` y `settlement-modal.tsx`.

- **«Ya ganado» y «Por celebrar» van separados.** El primero son los conciertos celebrados, cerrados o cancelados; el segundo, lo vendido hasta hoy menos todos sus gastos.
- **Los resultados van sin IVA.** Solo la recaudación total lo lleva, y lo dice. El IVA de la entrada (10 % de serie) se cambia en el cierre (`ticket-vat-select.tsx`).
- **Un cancelado sale si costó dinero,** y uno cerrado enseña las cifras del cierre.
- **Liquidación antes del concierto:** es una simulación y no se puede aprobar.
- **La comisión de venta** solo se pide si no está en los gastos. Nunca se da por cero.
- **`Corregir los datos`** sustituye una liquidación sin pagar por otra, en borrador.
- **Saldo a favor:** sale cuando los anticipos superan lo que le toca al artista.

### Gastos y cierre

`components/promoter/show/expenses/`, en la ficha de cada producción (`?tab=gastos`, `?tab=cierre`; `?tab=pagos` sigue valiendo). Finanzas enlaza ahí.

- Cada gasto avisa una sola vez y los avisos repetidos se agrupan (`lib/promoter/expenses.ts`).
- El caché sale del contrato, no se apunta a mano.
- **Los ingresos del cierre** vienen puestos: la taquilla sin IVA más las facturas emitidas.
- **Una factura repetida** (mismo beneficiario y número) avisa, y se guarda si la promotora confirma que es otra.
- El coste va siempre sin IVA; lo pagado y lo que falta por pagar, con impuestos.

### Otras reglas del panel

- **Inicio** avisa durante un mes cuando un artista llega a 25, 50, 100 o 250 votos en la ciudad de la promotora, o uno suyo en cualquiera.
- **Cotización:** cada línea nace sin proveedor. El más barato se sugiere con un botón; elige la promotora.
- **Reprogramar una reserva** avisa si la fecha choca con la exclusividad de otra del artista, y deja guardarla.
- **Correo:** solo entran las conversaciones con la etiqueta de Gmail elegida en `emails/settings` (`gmail-label-card.tsx`); sin ella, ninguna.
- **Editar un artista** usa el mismo formulario que el alta (`components/promoter/artists/new/artist-form.tsx`).

## Landing

`app/page.tsx` y `app/ca/page.tsx`: presentan GresK como un solo producto, primero la cultura y el público y después la promotora. Lenguaje editorial y cabecera propia. En este orden:
inicio, por qué GresK, la app (`fan-journey.tsx`), los dos lados, el panel, en qué punto estamos y las encuestas.

- **Capturas reales** del panel y de la app en `public/landing/`, sin pasar a grises. Se preparan con `npm run landing:images`. Las de la app (`app-*.webp`) son de la
  [demo](https://github.com/GresK-organitation/GresK-backend/blob/dev/docs/deployment.md#la-demo), con la cuenta de fan, a 390 × 780 y el doble de resolución.
- **Dos recorridos con el mismo formato** (`journey.tsx`): el de la app (`fan-journey.tsx`) y el de un show (`show-journey.tsx`). Pestañas, ←/→ y Anterior/Siguiente, y al final «Y mucho más». Las opciones de fecha y el modo evento
  solo salen como «En camino».
- **Dos encuestas** (`landing-surveys.tsx` → `POST /api/landing-survey`), la del público y la de promotoras: van a Google Sheets ([cómo](LANDING_SURVEY_SHEETS.md)). Se enlazan con
  `#opinion-publico` y `#opinion-promotora`. `?ref=` identifica a cada promotora y abre la suya.
- **Dos idiomas:** castellano en `/` y catalán en `/ca`, con el selector `ES / CA` de la cabecera, que conserva `?ref=`. La página es una sola
  (`components/landing/landing-page.tsx`) y los textos están en `components/landing/content/` (`es.ts` y `ca.ts`): **un texto que cambia, cambia en los dos**. Las capturas y las
  páginas legales están solo en castellano.
- **Vídeo y enlace para reservar llamada:** en `LANDING_CONFIG`.
- **Publicarla sola:** con `NEXT_PUBLIC_LANDING_ONLY=true` no hace falta backend, no sale «Entrar» y cualquier otra dirección vuelve a la portada.
