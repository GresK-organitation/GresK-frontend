# Plan de mejora: pestaña Explora (v2)

Fecha: 30-11-2026. Estado: fases 1 a 4 y las etiquetas de la fase 5 implementadas; el alta de grupos está en `PLAN_ALTA_GRUPOS.md`.

La v1 (feed con chips arriba) se implementó y se descartó: los chips quedan lejos del pulgar y obligan a elegir. La v2 sustituye los chips por secciones que aparecen al deslizar.

## Objetivo

Que alguien abra Explora en el móvil y, solo deslizando, escuche artistas emergentes y locales de su zona.

## Principios

1. Todo se encuentra bajando. Nada imprescindible arriba.
2. Lo que se toca a menudo (escuchar, guardar) va en la parte baja de cada tarjeta.
3. Ritmo: no repetir el mismo formato más de dos veces seguidas.
4. Cada recomendación dice por qué está ahí.
5. Una sección sin datos no se pinta.

## Recorrido propuesto

| Orden | Bloque | Formato | Sustituye a |
|---|---|---|---|
| 1 | Artista del día | Foto casi a pantalla completa | Para ti |
| 2 | Tocan cerca esta semana | Carrusel de carteles, con enlace al mapa | Cerca y Esta semana |
| 3 | Dos artistas | Tarjetas grandes | |
| 4 | Lo que mejor suena en directo | Lista corta de mejor valorados | Pulso |
| 5 | Dos artistas | Tarjetas grandes | |
| 6 | Recién llegados | Rejilla de 2 columnas | Nuevos |
| 7 | Alguien estuvo allí | Una reseña destacada | Pulso |
| 8 | Salas con vida | Carrusel de salas | Pulso |
| 9 | Más artistas | Carga continua, con final claro | |

- Cabecera: solo el título y un icono de buscar, que se van al deslizar.
- Ciudad: dentro del bloque 2 ("en Barcelona · cambiar").
- Ubicación: se pide con un botón dentro del bloque 2, no al abrir.
- Guardados: pasan a Perfil.
- Tocar la pestaña Explora estando en ella vuelve arriba.

## Pulso de la comunidad

Se mueve de Inicio a Explora, repartido entre los artistas y no como bloque.

| Ranking actual | Qué hacer |
|---|---|
| Artistas mejor valorados | Se queda (bloque 4), con un mínimo de reseñas |
| Salas más visitadas | Se queda (bloque 8) |
| Eventos más comentados | Se convierte en la reseña destacada (bloque 7) |
| Artistas más reseñados | Fuera: favorece a quien ya es conocido |
| Géneros en tendencia | Fuera: pocos artistas tienen género |
| Mejor sell-through | Fuera: es un dato de promotora |

- La ventana actual es de 365 días; para un "pulso", usar 30 y ampliar si no hay datos.
- Los datos de relleno de desarrollo (`DEV_FALLBACK_ROWS`) no deben verse en Explora.
- `/tendencias` se mantiene como "ver todo".
- Inicio queda para lo social: reseñas de quien sigues, creadores y crónicas.

## Mejoras de diseño (desde el usuario)

1. **Mini reproductor fijo abajo:** escuchar y seguir deslizando sin perder la música.
2. **Volver donde estaba:** al regresar de una ficha, conservar la posición.
3. **Motivo visible:** "Toca a 800 m", "Nuevo en GresK", "Gusta a quien le ha visto".
4. **Corazón abajo,** junto al de escuchar.
5. **Fotos en color** en Explora (excepción a `DESIGN_SYSTEM.md`, por aprobar).
6. **Sin foto:** fondo de color e iniciales, más bajo que una tarjeta con foto.
7. **Algo distinto cada día:** el artista del día y el orden rotan.

## Fases

### Fase 0: maqueta
Recorrido completo navegable en móvil con datos de ejemplo, sin tocar la app.
Hecho cuando: está aprobado el orden, los formatos y el color.

### Fase 1: recorrido vertical (frontend) — hecha
Quitar chips; bloques 1, 2, 3, 6 y 9; motivo visible; corazón abajo; conservar posición; Guardados en Perfil.
Hecho cuando: a 375 px se llega a todo deslizando, y volver de una ficha no reinicia la lista.

### Fase 2: pulso en Explora (frontend) — hecha
Bloques 4, 7 y 8; retirar el pulso de Inicio.
Hecho cuando: el pulso no está duplicado y ningún bloque vacío se muestra.

### Fase 3: escucha continua (frontend) — hecha
Mini reproductor. Límite: con el reproductor incrustado de Spotify no se puede garantizar la reproducción automática; probarlo en móvil antes de comprometerlo. Hoy hay que pulsar también el play de Spotify; la alternativa es su API de reproductor (script externo).

### Fase 4: datos (backend) — hecha
Decidido: los artistas existentes siguen visibles y se pueden ocultar; Explora sigue exigiendo sesión.

Foto de Spotify y enlace de escucha en el resumen, ciudad estructurada, visibilidad pública por artista, orden con rotación. El acceso sin sesión se descartó.

### Fase 5: estilos (hecho) y alta de artistas (plan en `PLAN_ALTA_GRUPOS.md`)
Etiquetas de estilo libres, "Suena a", y que los grupos creen o reclamen su perfil. Necesita plan aparte.

## Límites conocidos (base de datos local)

- 10 de 24 artistas tienen foto y 1 tiene enlace de Spotify.
- Solo las promotoras pueden crear artistas.
- La lista de artistas exige sesión.

## Decisiones pendientes

1. ¿Mover el pulso repartido y recortado? Recomendación: sí.
2. ¿Fotos en color? Recomendación: sí.
3. ¿Quitar la barra de ciudad y dejarla dentro de "Tocan cerca"? Recomendación: sí.
