# Plan de mejora: pestaña Inicio

Fecha: 30-11-2026. Estado: **fase 1 implementada (01-12-2026)**; fases 2 a 4 pendientes. La revisión de abajo describe cómo estaba antes.

## Objetivo

Que al abrir Inicio se vea en segundos qué está haciendo tu gente, y que apetezca seguir bajando.

Reparto entre pestañas (se respeta): Explora = descubrir artistas; Mi Noche = tus entradas y qué hacer hoy; Perfil = tu rastro; **Inicio = tu gente y lo que se cuenta**.

## Revisión del estado actual

Revisado en código y en móvil (375 px) **sin sesión**. La vista con sesión no se ha visto en pantalla; lo que se dice de ella sale del código.

| # | Problema | Dónde |
|---|---|---|
| 1 | Sin sesión, la cabecera se queda en `// …` y se pide el dashboard igualmente (403) | `app/feed/page.tsx:19` |
| 2 | Todo son tarjetas blancas casi iguales; sin sesión, unas 7 pantallas de crónicas seguidas | `components/dashboard/inicio-feed.tsx` |
| 3 | El nombre del autor de una reseña no lleva a su perfil y no hay avatar | `inicio-feed.tsx:150` |
| 4 | Solo se muestra una reseña por concierto: si van tres amigos, dos desaparecen | `pickReviews` |
| 5 | Máximo 15 reseñas; primero todas las de seguidos y luego comunidad, sin tener en cuenta si son recientes | `pickReviews` |
| 6 | Una petición por cada concierto asistido, y hasta dos por cada recomendación de creador | `loadCommunity`, `CreatorColumnRow` |
| 7 | Al volver de una ficha no se conserva la posición (Explora sí lo hace) | `InicioFeed` |
| 8 | Si falla una carga, se muestra como "no hay contenido", sin reintentar | `InicioFeed` |
| 9 | Las fotos de las crónicas son simuladas en desarrollo; el backend no las guarda, así que en producción saldrán sin foto | `DEV_CHRONICLE_PHOTOS` |
| 10 | La sección `01 / PARA TI` es la única, así que el número no aporta | `InicioFeed` |

Datos de la base local (condicionan cómo se ve lo social): 144 usuarios, 24 relaciones de seguimiento de 4 usuarios, 2 eventos futuros, 1 sello, 0 artistas guardados. Para probar harán falta datos de ejemplo.

## Recuadro destacado

**Recomendado: "Plan con tu gente".** El próximo concierto al que va o quiere ir gente que sigues: cartel, fecha, avatares ("Ana, Leo y 2 más") y un botón "Me apunto".

- Es lo único que no está ya en otra pestaña y lleva a una acción.
- Necesita backend (fase 3). Hasta entonces, el mismo hueco muestra **"La noche de tu gente"**: el concierto reseñado más recientemente por tus seguidos, con foto, quiénes y su nota media.
- Sin seguidos: "Encuentra a tu gente", con personas sugeridas.
- Un solo elemento, sin carrusel.

Descartados: tu próxima entrada (ya está en Mi Noche), evento recomendado (se sacó de Inicio a Mi Noche), crónica del día (no invita a hacer nada).

## Propuestas sociales

| Propuesta | Qué ve el usuario | Backend |
|---|---|---|
| Actividad de tu gente | Reseñó, estuvo en (sello), pide que venga un artista | Endpoint de feed. Guardados: hoy solo viven en el navegador |
| Agrupación | "Ana y 2 más estuvieron en X" en vez de tres tarjetas | En el mismo endpoint |
| Voy / Me interesa y quién va | Señal ligera, sin comprar entrada | Nuevo |
| Reacciones de un toque | "Yo también estuve", "Quiero ir" | Nuevo (hoy solo hay voto en reseñas) |
| Personas sugeridas | "Coincidisteis en 2 conciertos" | Nuevo |
| Comentarios | Conversación bajo una reseña o plan | Nuevo, con reporte y bloqueo |

Chat efímero y quedadas: fuera de este plan (exigen moderación).

**Privacidad, antes de publicar actividad:** hoy solo existe cuenta pública o privada. Hace falta un ajuste "mostrar a mis seguidores a qué conciertos voy", **desactivado por defecto**.

## Formato del feed

| Opción | Cómo es | Valoración |
|---|---|---|
| A. Revista con ritmo | Bajada vertical con formatos distintos y cortes por tiempo (Hoy, Esta semana, Antes) | **Recomendada** |
| B. Historias arriba | Círculos de amigos que se abren a pantalla completa | Llamativo, pero queda vacío con poca gente |
| C. Pantalla completa por tarjeta | Un contenido por pantalla, con imán | Cansa con texto y fotos escasas |

Recorrido de la opción A:

1. Cabecera mínima (saludo y buscar) que se va al deslizar.
2. Recuadro destacado.
3. Fila compacta de avatares con novedades.
4. Actividad corta en líneas, no en tarjetas.
5. Una reseña como cita grande sobre foto.
6. Recomendación de creador en formato cartel.
7. Dos o tres crónicas compactas juntas.
8. "Personas que quizá conozcas".
9. Marca "Ya estás al día", y debajo lo antiguo.

Reglas: no más de dos formatos iguales seguidos; las categorías de la reseña (artista, sonido, sala…) se ven al desplegar; sin barras de filtros arriba; un bloque sin datos no se pinta.

## Aclaraciones antes de la fase 1 (30-11-2026, propuestas por confirmar)

### Qué existe de lo que enseña la maqueta

| Elemento | Estado |
|---|---|
| Reseñas de seguidos, asistencia verificada, notas por categoría | Existe |
| Crónicas y recomendaciones de creadores | Existe |
| Listas | Existe (menú ☰ > Listas), pero no hay forma de saber en el feed quién creó una. Se quita de la maqueta |
| "Quiere que venga" | El voto existe; verlo de tus seguidos, no |
| Sellos del pasaporte | Existen; que los vean otros, no |
| Guardar artista | Solo en el navegador; nadie más puede verlo |
| Voy / quién va, "Yo también estuve", "Coincidisteis" | No existe |

### Recuadro: de qué depende

Se muestra el primero que se cumpla:

| Caso | Condición | Qué sale | Fase |
|---|---|---|---|
| Sin sesión | — | Invitación a entrar | 1 |
| C | No sigues a nadie | Encuentra a tu gente | 1 (sugerencias personalizadas: 4) |
| A | Alguien que sigues va a un concierto futuro y ha activado mostrarlo | Plan con tu gente: el de más gente; a igualdad, el más próximo | 3 |
| B | Alguien que sigues ha reseñado con texto en los últimos 30 días | La noche de tu gente: el concierto reseñado más recientemente | 1 |
| Ninguno | Sigues a gente sin planes ni reseñas recientes | Sin recuadro | 1 |

### Historias de tu gente

Tocar un avatar abre a pantalla completa lo último de esa persona: barras de progreso, tocar para avanzar o retroceder, deslizar abajo para cerrar, al acabar pasa a la siguiente. Sin avance automático. Anillo naranja si hay algo sin ver; primero las no vistas. Solo aparece quien tiene actividad (hasta 5 elementos de los últimos 30 días). En fase 1 puede hacerse solo con reseñas; "visto" se guarda en el navegador.

### Escuchar en una recomendación de creador

El botón depende de lo recomendado: artista con Spotify = suena en el mini reproductor sin salir de Inicio; artista sin Spotify = "Ver artista"; evento = "Ver evento"; lista = "Ver lista"; sala = sin botón (no tiene ficha). Hoy solo 1 de 24 artistas de la base local tiene enlace de Spotify.

### Se cuenta

Solo entradas de fuentes RSS que un administrador ha aprobado (medios), recogidas cada 30 minutos. No incluye reseñas de usuarios ni de creadores. Abre la web del medio. Se propone llamarlo "En los medios".

### Seguir bajando

Carga sola, sin botones. "Ya estás al día" separa lo nuevo desde la última visita; debajo siguen reseñas antiguas, creadores y crónicas (de tres en tres). Final real: "Eso es todo", con enlace a Explora. Hoy el tope es de 15 reseñas; se quita para las de seguidos.

## Acordado tras revisar la maqueta

- La maqueta solo enseña acciones que se pueden construir. Fuera "Me apunto", "Yo también estuve", "Coincidisteis" y la actividad de listas, guardados y votos.
- Los recuadros se deslizan entre sí. Orden en fase 1: "La noche de tu gente" y "Encuentra a tu gente". "Plan con tu gente" se añade en fase 3 (en la maqueta va marcado `FASE 3`). Sin seguidos, no sale "La noche de tu gente". Esto sustituye a la regla de "el primero que se cumpla".
- Encima del recuadro: las historias de tu gente, y nada más (propuesta).
- "Se cuenta" como portada justo debajo del recuadro: una noticia grande y dos pequeñas (propuesta).

## Historias: contenido (aprobado: reseñas y fotos/vídeos del diario en fase 1)

| Contenido | Qué hace falta | Cuándo |
|---|---|---|
| Reseña | Nada | Fase 1 |
| Fotos y vídeos del diario (solo entradas públicas) | Endpoint de entradas públicas de seguidos; botón de reportar | Fase 1 |
| Foto de reseña | Subida real: hoy el botón guarda una URL de ejemplo y suma 20 puntos (`app/my-events/[id]/review/page.tsx:208`) | Fase 1, arreglo |
| "Estuvo en" (sello) | Endpoint y ajuste de privacidad | Fase 2 |
| "Quiere que venga" + "Yo también" | Endpoint y consentimiento | Fase 2 |
| "Va a" | Fase 3 | Fase 3 |

Reglas: lo del mismo concierto va junto; cuenta la fecha de publicación (30 días); las importaciones masivas del diario no salen; fuera puntos, niveles y nuevos seguidos.

La fase 1 deja de ser solo frontend: endpoint de entradas públicas de seguidos, reportar contenido y forma de revisar los reportes. El botón de foto de las reseñas se quitó el 01-12-2026; la subida real queda pendiente. El backend aún suma 20 puntos si recibe cualquier `photoUrl` (`Review.java:75`).

## Fase 1: lo que se ha hecho y lo que no

Hecho: historias (reseñas y fotos/vídeos públicos del diario, reportar), recuadros deslizables, portada "Se cuenta", reseñas agrupadas, creadores con botón según lo recomendado, "Ya estás al día", "Eso es todo", vista sin sesión, posición al volver, reintento si algo falla, pestaña "Reportes" del administrador, migración `V85`.

No hecho: analítica de uso. Siguen para la fase 2: reseñas de la comunidad con una petición por concierto, dos peticiones por recomendación de creador y fotos de crónicas. "Visto" y "última visita" se guardan en el navegador.

## Fotos en las reseñas (14-12-2026)

Al valorar un concierto se pueden subir hasta 10 fotos; se guardan como entrada del diario unida al evento, privada salvo que se marque "Que las vean mis seguidores". En Inicio, la primera foto de alguien de tu gente sustituye al cartel en la reseña y en "La noche de tu gente"; las fotos sin reseña salen como bloque propio. Se pueden reportar. Sin hacer: elegir concierto en el formulario del diario (`/journal/new`), vídeos en el feed (solo en historias) y añadir fotos a una valoración ya enviada.

## Fases

### Fase 0: maqueta
Recorrido navegable en móvil con datos de ejemplo, sin tocar la app.
Hecho cuando: están aprobados el recuadro, el orden y los formatos.

Maqueta hecha (30-11-2026), pendiente de aprobar: https://claude.ai/artifact/T824ZvxYNGi33tD33apRVj

### Fase 1: rediseño con lo que ya existe (frontend)
Problemas 1, 3, 4, 7, 8 y 10; formatos nuevos; "La noche de tu gente"; estado sin seguidos; vista sin sesión con invitación clara.
Hecho cuando: a 375 px no hay dos pantallas seguidas con el mismo formato y volver de una ficha no reinicia la lista.

### Fase 2: feed en el servidor (backend y frontend)
`GET /users/me/feed` con cursor: reseñas, sellos, guardados, listas públicas y votos "que venga", con autor, avatar, evento y agrupación, respetando cuentas privadas. Calculado al leer. Fotos de crónicas en la ingesta. Resuelve 5, 6 y 9.
Hecho cuando: Inicio carga la primera pantalla con una sola petición de feed.

### Fase 3: planes (backend y frontend)
Voy / Me interesa, quién va, ajuste de privacidad y "Plan con tu gente" en el recuadro. Compartir un plan fuera de la app.
Hecho cuando: nadie aparece en "quién va" sin haberlo activado.

### Fase 4: conversación y crecimiento
Reacciones, personas sugeridas, "nuevo desde tu última visita", avisos dentro de la app y, al final, comentarios con reporte y bloqueo.

## Cómo saber si funciona

Profundidad de bajada, toques en el recuadro, porcentaje de usuarios que siguen a alguien y "Me apunto" por semana. Hoy no he visto analítica en Inicio; habría que añadirla en la fase 1.

## Decisiones pendientes

1. ¿Recuadro "Plan con tu gente"? Recomendación: sí.
2. ¿Formato A? Recomendación: sí.
3. ¿Las crónicas pierden peso y quedan agrupadas? Recomendación: sí.
4. ¿"Quién va" desactivado por defecto? Recomendación: sí.

`BACKEND_PROPOSALS.md` está en parte desfasado: el voto "que venga a mi ciudad" ya existe (`/api/v1/discovery/bring-them`).
