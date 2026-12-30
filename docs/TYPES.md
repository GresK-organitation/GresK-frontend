# GresK — Tipos

Los tipos de la API viven en `lib/api/types/`, un archivo por módulo del backend con el mismo nombre que su cliente
(`lib/api/event.ts` y `lib/api/types/event.ts`). Los comunes son `page.ts` (páginas de una lista) y `error.ts` (errores).

- El nombre es el del DTO de Java: `EventResponse`, `CreateEventPayload`.
- Un campo que puede faltar se escribe `campo: T | null` si el backend lo manda vacío y `campo?: T` si no lo manda.
- Los tipos que solo usa una pantalla se quedan en ella.
- Si cambia un DTO, se cambia aquí en el mismo bloque de trabajo.

## Por qué no se generan desde OpenAPI

Se evaluó `openapi-typescript` el 2026-12-24 contra `/v3/api-docs` del backend (340 rutas, 429 esquemas). Hoy empeoraría los
tipos: ninguna de las 249 respuestas marca qué campos son obligatorios ni cuáles pueden ser `null`. Todos saldrían opcionales y
habría que comprobarlos uno a uno.

Merecerá la pena cuando el backend los marque. El otro inconveniente, dos clases con el mismo nombre, ya está resuelto. Hasta entonces, el
contrato de un backend local (`/swagger-ui.html`) sirve para comprobar un tipo a mano.
