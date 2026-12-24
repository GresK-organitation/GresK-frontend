# GresK — Propuestas para backend (funcionalidades pendientes)

Estas cuatro funcionalidades formaban parte de la propuesta original de reorganización móvil pero
requieren trabajo de backend nuevo, por lo que se quedaron fuera de la implementación de frontend.
Cada apartado es una propuesta breve pensada para pasar directamente al equipo de backend como
punto de partida de la conversación — no es una spec cerrada.

---

## 1. Grafo de follow entre usuarios — ✅ implementado (2026-09-16)

El grafo de follow (búsqueda de usuarios, seguir/dejar de seguir, cuentas privadas con
solicitudes pendientes, followers/following, follow-stats) ya tiene backend real y frontend
implementado — ver `lib/api/social.ts` y `components/social/*`. La propuesta original de
`UserFollow`/`ActivityEvent` de más abajo queda obsoleta en la parte de `UserFollow` (ya existe
con soporte de privacidad, más completo de lo propuesto aquí); lo único que sigue pendiente de
verdad es el **feed cronológico de actividad** (`ActivityEvent` — check-ins, reseñas publicadas,
fotos compartidas) que se apoya en este mismo grafo:

**Modelo de datos pendiente**:
- `ActivityEvent` (id, userId, type: `CHECK_IN` | `REVIEW_PUBLISHED` | `PHOTO_SHARED`, eventId?,
  reviewId?, mediaUrl?, createdAt, visibility).

**Endpoint pendiente**:
- `GET /users/me/feed?page=&size=` — actividad de la gente que sigo, paginada.

**Consideraciones**:
- Decidir feed "pull" (calculado al leer) vs "push" (fan-out al escribir) según el volumen
  esperado de usuarios/seguidores.
- Reutilizar el modelo de reseñas ya existente como fuente de `REVIEW_PUBLISHED` en vez de
  duplicar datos.
- Respetar la privacidad ya implementada (`isPrivate`/followers aceptados) al decidir qué
  actividad es visible para quién.

---

## 2. Voto "Tráelo a mi ciudad" (Bring Them de usuarios)

**Qué es**: los usuarios votan qué artistas les gustaría ver en su ciudad, como señal de demanda
para las promotoras.

**Nota de naming**: ya existe "Bring Them" en el panel de promotoras (gestión de fichajes de
artistas) — para la feature de usuario recomendamos otro nombre de cara al público (p. ej.
"Tráelo a mi ciudad") para no mezclar ambas audiencias.

**Modelo de datos**:
- `ArtistDemandVote` (id, userId, artistId, city, createdAt), único por (userId, artistId, city).

**Endpoints**:
- `POST /artists/{id}/demand-votes` (body: `city`)
- `DELETE /artists/{id}/demand-votes`
- `GET /artists/{id}/demand-votes/count?city=`
- `GET /users/me/demand-votes`

**Consideraciones**:
- Límite de frecuencia / anti-spam.
- Agregación por ciudad para el ranking de demanda que vería la promotora.
- Posible notificación al usuario si el artista acaba confirmando fecha en su ciudad.

---

## 3. Concert Buddies & Chat Efímero

**Qué es**: punto de encuentro para buscar acompañante antes de un concierto, más un chat de sala
activo en una ventana horaria concreta (48h antes del evento / 24h después).

**Modelo de datos**:
- `EventMeetupPost` (id, userId, eventId, message, createdAt, expiresAt)
- `EventChatMessage` (id, eventId, userId, message, createdAt) — la ventana de actividad se deriva
  de `event.eventDate`, no se guarda por mensaje.

**Endpoints**:
- `POST /events/{id}/meetup-posts`, `GET /events/{id}/meetup-posts`
- `GET /events/{id}/chat`, `POST /events/{id}/chat/messages` (solo aceptar escritura/lectura
  dentro de la ventana horaria)

**Consideraciones**:
- Moderación: reporte y bloqueo de usuarios — implica quedar en persona con desconocidos, así que
  esto no es opcional.
- Elegir infraestructura real-time: WebSocket dedicado vs polling corto (más simple, quizás
  suficiente dado el volumen de mensajes esperado por sala).
- Borrado automático de mensajes al cerrar la ventana ("efímero" de verdad, no solo ocultos en
  el cliente).

---

## 4. Ruta Cultural Pre/Post

**Qué es**: recomendaciones contextuales (bares de previa, tiendas de discos, afterparties) cerca
del recinto, que se activan 24h antes del concierto.

**Modelo de datos**:
- `VenueRecommendation` (id, venueId, type: `PRE_SHOW` | `AFTER_PARTY` | `RECORD_STORE`, name,
  description, address, latitude, longitude, partnerPerk?) — contenido editorial curado, no
  generado automáticamente.

**Endpoints**:
- `GET /venues/{id}/recommendations` (público)
- Endpoints de administración para que el equipo de contenido las gestione (crear/editar/borrar).

**Consideraciones**:
- Es contenido 100% curado a mano — no hay integración con un proveedor de lugares (tipo Google
  Places) todavía, así que la cobertura inicial quedará limitada a los recintos con más eventos.
- Una integración con un proveedor de lugares externo queda como posible fast-follow para escalar
  la cobertura sin depender solo de carga manual.
