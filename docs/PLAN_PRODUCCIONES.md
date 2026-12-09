# Plan de mejora — Producciones y alta de producción

Revisión de `/promoter/productions` y `/promoter/new-event` desde dos ángulos: UI/UX
(jerarquía, densidad, estados) y operativa de promotora musical (qué necesita saber y hacer
alguien que programa 5–30 shows a la vez). Fecha: 2026-10-28.

## 1. Diagnóstico de `/promoter/productions`

| # | Problema | Por qué importa a una promotora |
|---|----------|----------------------------------|
| 1 | **Sin resumen de cartera.** Se entra directo a una lista. | Lo primero que se pregunta es "¿qué me quema hoy?" y "¿cuánto llevo vendido?", no "¿cuántas hay?". |
| 2 | **Dos badges por tarjeta** (estado del Show + estado de la Ficha) sobre la imagen. | Son dos máquinas de estado distintas pero la promotora piensa en *una* etapa del concierto. |
| 3 | **Sin "siguiente acción".** Cuatro botones de igual peso en cada tarjeta. | Cada producción tiene un único siguiente paso lógico (poner opción, confirmar, completar ficha, abrir venta, liquidar). |
| 4 | **Sin alertas operativas.** `lib/dashboard/show-health.ts` ya calcula salud (contratos, plazos de pago) pero el listado no la usa. | Opción a punto de caducar, sin recinto, sin ficha, rider sin confirmar, contrato sin firmar. |
| 5 | **Filtro por estado descarta los eventos sin show** (`p.show?.status !== statusFilter`). | Un evento huérfano desaparece en cualquier filtro salvo "Todos". |
| 6 | **Orden único por fecha descendente**, futuros y pasados mezclados. | Se necesita "próximos primero" (asc.) y el histórico aparte. |
| 7 | **El cartel no aparece.** Ni cabeza de cartel ni nº de artistas. | Es el dato que identifica un concierto en el sector. |
| 8 | **Búsqueda solo por nombre.** | Se busca por artista, sala o ciudad. |
| 9 | **Error de carga silencioso** (`console.error`) y lista vacía indistinguible de "sin datos". | Un 403/500 parece "no tienes producciones". |
| 10 | **CTA "Nueva producción" ocupa un bloque entero** sobre la lista. | Empuja el contenido real fuera de la primera pantalla; debería ser acción de cabecera. |
| 11 | **Estadísticas (recaudación, conversión, valoración) en todas las tarjetas**, incluso antes de abrir venta. | Ruido: antes de `EN_VENTA` no hay ventas; la valoración solo existe tras el evento. |
| 12 | **Una sola vista (lista).** | Calendario y tablero por etapa son las vistas naturales de programación. |

## 2. Propuesta

### 2.1 Cabecera con pulso de la cartera
Tira de 4 cifras (rejilla `gap-px`, estilo `/my-events`): **Próximas 30 días**, **Entradas vendidas / aforo**,
**Recaudación**, **Requieren atención**. La última filtra la lista al pulsarla.

### 2.2 Una etapa, una tarjeta compacta
- Un único **carril de etapa** (BORRADOR → OPCIÓN → CONFIRMADO → EN VENTA → DIRECTO → FINAL → LIQUIDADO)
  con el paso actual relleno; la ficha pública pasa a ser un dato secundario ("ficha en borrador").
- Línea de cartel: `CABEZA +2` (vía `event.artists`, hoy solo en el detalle del evento).
- Métricas de venta solo desde `EN_VENTA`; valoración solo `FINALIZADO+`.
- **Una acción primaria** según etapa (`[ CONFIRMAR -> ]`, `[ COMPLETAR FICHA -> ]`, `[ ABRIR VENTA -> ]`,
  `[ LIQUIDAR -> ]`) y el resto en menú `[ … ]` (duplicar, ficha pública, cotización, flash deal).
- **Chips de alerta** en naranja (`#FF3B00`): `OPCIÓN CADUCA EN 6 H`, `SIN RECINTO`, `SIN FICHA`,
  `RIDER SIN VINCULAR`, `CONTRATO SIN FIRMAR`. Reutilizar `show-health.ts`.

### 2.3 Filtrado y orden
- Segmentos: **Próximas · En venta · Pasadas · Todas** (en vez de 9 pestañas de estado; el estado fino pasa a un filtro secundario).
- Orden: próximas ascendentes, pasadas descendentes. Los eventos sin show se tratan como `Show = null` en todos los filtros.
- Búsqueda por nombre, artista, sala y ciudad.

### 2.4 Vistas
Lista (por defecto) · **Calendario mensual** (reutilizar `PromoterCalendar`) · **Tablero por etapa** (columnas, como `/promoter/bookings`).

### 2.5 Estados
Error de carga con `[ REINTENTAR ]`; vacío distinto para "sin producciones" y "ningún resultado con estos filtros".

### Orden de ejecución
1. **HECHO** — Cabecera de cifras + alertas + acción primaria (menú `[ … ]` para el resto).
2. **HECHO** — Segmentos (Próximas/En venta/Pasadas/Todas), orden, búsqueda por nombre/sala/ciudad, filtro de etapa que incluye eventos sin show (bug #5), estado de error con reintento. Alertas implementadas: opción caducada/por caducar, sin recinto, sin ficha, pendiente de liquidar, venta floja. Pendientes (necesitan más datos): rider sin vincular, contrato sin firmar, y búsqueda por artista.
3. Cartel en la tarjeta (requiere añadir `artists` al DTO de `/promoters/me/events`, ver §4).
4. Calendario y tablero.

## 3. Alta de producción (`/promoter/new-event`) — HECHO

Migrada al lenguaje editorial (ya no usa `BRUTAL_CARD`, `rounded-*` ni sombras):

- Cabecera `EditorialPageTitle` con acción `[ Ir a la producción -> ]` y aviso de **borrador recuperado** con `[ Empezar de cero ]`.
- Apartados numerados `01 /`… con check de completado.
- **Panel "Vínculos"** (sticky en escritorio, compacto en móvil): Datos · Recinto · Ficha pública · Cartel · Rider · Viabilidad,
  con datos reales del backend, el siguiente paso y, cuando lo obligatorio está completo, enlace a confirmar/abrir venta.
- **Nuevo apartado 04 Rider técnico**: lista los riders *publicados* de los artistas del cartel y vincula el elegido
  (antes solo se podía desde un modal del dashboard).
- Simulador: precio medio precargado desde la ficha pública; refresca el show al calcular para que el panel lo marque.
- Campos de fecha/hora en zona local (antes se leían con `slice` del ISO en UTC → la hora se desplazaba al recuperar un borrador).

## 4. Auditoría de vínculos

Verificado leyendo frontend y backend (`modules/show`, `event`, `rider`, `booking`, `promoter`).

### Funcionan
| Vínculo | Cómo |
|---------|------|
| Show → Ficha pública | `PUT /shows/{id}/listing` crea/actualiza el Event en DRAFT y guarda `linkedMarketplaceEventId`; `open-sales` solo publica. |
| Ficha → Recinto | El `venueId` se toma del `VenueBooking` del show (la dirección no se puede divergir). |
| Aforo a la venta ≤ aforo del recinto | `SetListingDraftService` lanza `VenueCapacityExceededException` (422, se muestra en el campo). |
| Ficha → Artistas | `artistIds` ordenados, el primero es cabeza de cartel; se limitan a la cartera de la promotora. |
| Event → Show en el listado | `PromoterEventQueryRepository` resuelve `show_id` con subconsulta; la tarjeta además usa `show.linkedMarketplaceEventId`. |
| Duplicar show | Clona la ficha (géneros, precio, aforo, artistas). |

### Fallos encontrados
| Sev. | Fallo | Estado |
|------|-------|--------|
| Alta | **Editar nombre/fecha de un show no actualiza la ficha pública** (`UpdateShowDetailsService` solo toca el Show). La venta publicaría título y fecha antiguos. | **Corregido en front** con `lib/promoter/listing-sync.ts` (`PUT /events/{id}`). Debe corregirse en backend. |
| Alta | **Cambiar de recinto no actualiza el recinto de la ficha** ni revalida el aforo (`SelectVenueService`). | **Corregido en front** (`syncListingVenue`, recorta el aforo y avisa). Debe corregirse en backend. |
| Media | **Un evento admite un único rider** (`ChecklistAlreadyExistsException`); un cartel de varios artistas con riders distintos no es modelable. | Aviso en la UI. Backend: checklist por (evento, artista). |
| Media | **El rider de hospitality no se vincula a eventos** (`HospitalityRider` no tiene relación con `Event`). | Pendiente backend. |
| Media | **Bookings (holds de artista) no se vinculan al show**: `Booking.linkedEventId` existe pero ningún caso de uso ni endpoint lo rellena. Un hold confirmado no aparece en la producción. | Pendiente backend: `POST /shows/{id}/bookings/{bookingId}` o vínculo al crear hold. |
| Media | **Caché de los artistas ≠ costes del simulador.** `PromoterArtist.fee` es texto libre ("Desde 2.000€"). | Pendiente: `feeAmount` numérico + precarga de la línea `ARTIST_FEES`. |
| Baja | El recinto no avisa de **curfew / licencia / evacuación** al elegir fecha y hora. | Propuesta: aviso en el apartado 02 con `GET /venues/{id}/curfew`. |
| Baja | El borrador recuperado vive en `localStorage` (por navegador). | Propuesta: `GET /shows?status=BORRADOR` y retomar el último desde el servidor. |

### Cambios de backend recomendados (por prioridad)
1. `UpdateShowDetailsService` y `SelectVenueService` deben llamar al `MarketplaceListingPort` para sincronizar título/fecha/recinto (y rechazar aforos superiores). Con eso se puede retirar `listing-sync.ts`.
2. Vincular `Booking` ↔ `Show` (y mostrar el booking en la ficha de producción).
3. Checklist de rider por artista del cartel + vínculo de hospitality rider.
4. `artists` (nombre del cabeza de cartel + nº) en `PromoterEventDTO`.
5. `feeAmount` numérico en `Artist`.
