# GresK — Arquitectura del frontend

Next.js 16 (App Router), React 19, TypeScript estricto y Tailwind 4. Habla con una sola API, la de
[GresK-backend](https://github.com/GresK-organitation/GresK-backend/blob/dev/docs/architecture.md). El mapa de carpetas está en el [README](../README.md);
aquí, las decisiones.

## Capas

```mermaid
flowchart LR
    app["app/<br/>rutas"] --> components["components/<br/>por dominio"] --> hooks["hooks/<br/>datos y navegador"] --> lib["lib/<br/>reglas"] --> api["lib/api/<br/>cliente"] --> backend["Backend<br/>/api/v1"]
```

- Una página reúne datos y piezas. Si crece, sus partes van a `components/<dominio>/`.
- `components/ui/` no conoce la API ni el negocio.
- `lib/` no importa React, salvo los dos contextos (`auth-context.tsx`, `player-context.tsx`).
- Solo `lib/api/` llama a `fetch`; lo vigila ESLint.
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

## Cabeceras de seguridad

Las pone `next.config.ts` en todas las respuestas desde `lib/security-headers.ts`. La política de contenido (CSP) es una lista cerrada: el backend, Mapbox, Plausible, Spotify y Sentry.
**Un servicio externo nuevo hay que añadirlo ahí** o el navegador lo bloqueará. `script-src` lleva `'unsafe-inline'` porque las páginas se generan al compilar y Next mete en ellas sus
propios scripts; un `nonce` obligaría a pintarlas en cada visita.

## Errores en Sentry

`lib/monitoring` manda a Sentry los fallos inesperados del navegador y del servidor de Next, solo si hay `NEXT_PUBLIC_SENTRY_DSN`. No se mandan los errores de red ni los 4xx, y antes de
salir se quitan usuario, IP, cookies y peticiones, y se tapan emails, tokens e ids de las direcciones. El navegador no descarga Sentry hasta el primer error. Para avisar de un fallo
que se captura a mano: `reportError(error, ruta)`.

El resto (logs, métricas y salud) es cosa del backend: [observability.md](https://github.com/GresK-organitation/GresK-backend/blob/dev/docs/observability.md).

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

## Rutas

No hay protección de rutas en el servidor: «quién» es a quién va dirigida, y quien no tenga permiso la verá vacía, porque los datos los niega el backend ([AUTH.md](AUTH.md)).
Qué enseña cada pantalla: [SCREENS.md](SCREENS.md).

### Públicas

| Ruta | Qué es |
|---|---|
| `/`, `/ca` | Landing en castellano y en catalán: la app, el panel y las encuestas |
| `/registro`, `/trabaja-con-nosotros` | Alta de fan y solicitud de promotora |
| `/tendencias` | Clasificaciones y crónicas |
| `/events/[id]`, `/last-minute/[id]` | Ficha de un concierto y oferta de última hora |
| `/contracts/public/[shareToken]`, `/riders/public/[token]`, `/adn-musical/[shareToken]` | Lo que se abre desde un enlace compartido |
| `/aviso-legal`, `/privacidad`, `/cookies` | Páginas legales |

### Fan

| Ruta | Qué es |
|---|---|
| `/feed` | Inicio: su gente y lo que se cuenta |
| `/explora` | Explora: recorrido diario |
| `/descubre`, `/descubre/[artistId]` | Buscador y ficha de artista |
| `/buscar` | Buscar artistas, conciertos y personas |
| `/my-tickets`, `/my-tickets/entradas`, `/my-tickets/[id]` | Mi Noche, todas las entradas y una con su QR |
| `/my-events`, `/my-events/[id]/review` | Historial de conciertos y valorar uno |
| `/perfil`, `/perfil/[userId]`, `/perfil/social` | Su cartel, el de otra persona, y seguidores |
| `/journal`, `/journal/new`, `/journal/[id]`, `/journal/import` | Diario |
| `/lists`, `/lists/[id]` | Listas |
| `/creadores`, `/tastemakers/[id]` | Creadores y la página de uno |

### Promotora (`/promoter/…`)

| Ruta | Qué es |
|---|---|
| `/promoter` | Inicio: qué toca hoy y cifras |
| `productions`, `new-event`, `shows/[id]`, `events/[id]/quote` | Producciones, crear una, su ficha y su cotización |
| `bookings`, `bookings/[id]`, `bookings/gantt` | Reservas de fecha, una, y por recinto |
| `tours`, `tours/new`, `tours/[id]`, `crew` | Giras, crear una, su ficha y el equipo que viaja |
| `scan` | Modo evento: aforo, escáner y contactos |
| `artists`, `artists/new`, `artists/[id]/edit` | Cartera de artistas, dar de alta y editar una ficha |
| `venues`, `venues/[id]`, `suppliers` | Directorio: recintos y proveedores |
| `bring-them` | Demanda por ciudad |
| `contracts`, `contracts/new`, `contracts/[id]` | Contratos |
| `contracts/library`, `contracts/templates`, `contracts/templates/[id]`, `contracts/clause-templates`, `contracts/company` | Plantillas, cláusulas y datos de la empresa |
| `riders`, `riders/new`, `riders/[riderId]/edit` | Riders |
| `emails`, `emails/[id]`, `emails/settings` | Bandeja, un correo y conectar Gmail |
| `unassigned` | Correos y contratos sin producción |
| `finance`, `finance/[eventId]`, `finance/settlements`, `finance/settlements/[id]` | Finanzas, un concierto y liquidaciones |
| `integrations` | Calendarios de Google y Outlook |
| `pending` | Cuenta a la espera de aprobación |

El calendario es un apartado del inicio, y `[...resto]` enseña el 404 dentro del panel.

### Administración

`/admin/dashboard`: aprobar promotoras, suspender usuarios, revisar medios y sellos, nombrar creadores y atender lo reportado.
