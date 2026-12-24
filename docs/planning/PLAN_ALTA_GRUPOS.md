# Plan: que los grupos se den de alta en GresK

Fecha: 30-11-2026. Estado: propuesta, sin implementar. Es la parte pendiente de la fase 5 de `PLAN_EXPLORA.md`.

## Objetivo

Que un grupo sin promotora pueda aparecer en Explora con su foto y su música.

## Punto de partida

- Todo artista pertenece a una promotora (`artists.promoter_id` es obligatorio) y solo las promotoras pueden crearlos.
- El rol `ARTIST` existe en el código, pero no he encontrado registro ni pantallas para él.
- `artist_explore_profile` ya guarda visibilidad, ciudad, estilo y "Suena a".

## Decisión principal: dónde vive un grupo sin promotora

| Opción | Qué implica | A favor | En contra |
|---|---|---|---|
| A. `promoter_id` opcional en `artists` | Un solo catálogo | Explora no cambia | Hay que revisar todo el CRM, que asume promotora |
| B. Perfil público aparte, que una promotora puede "fichar" | Tabla nueva; Explora une las dos | El CRM no se toca | Dos fuentes y riesgo de duplicados |

Recomendación: **B**. Separa lo que el grupo publica de lo que la promotora anota en privado (caché, contactos, contratos).

## Alta mínima

1. Cuenta con rol `ARTIST` y correo verificado.
2. Nombre, ciudad, 1 a 3 etiquetas de estilo, foto propia y un enlace de escucha (Spotify o Bandcamp).
3. Declaración de que tiene derechos sobre la foto y la música.
4. Queda "en revisión" y no aparece hasta que un administrador lo aprueba.

## Reclamar un artista que ya existe

El grupo pide la titularidad y un administrador la comprueba. Reclamar da control del perfil público, nunca acceso a los datos de la promotora.

## Moderación y seguridad

- Cola de revisión en `/admin`: aprobar, rechazar con motivo, ocultar.
- Límite de altas por cuenta y por IP.
- Botón "Denunciar" en la ficha.
- Baja y borrado del perfil a petición del grupo.

## Fases

1. Registro de grupo y perfil en revisión.
2. Cola de moderación.
3. Perfiles aprobados en Explora.
4. Reclamar artistas existentes.
5. Editar el perfil y ver cuánta gente escucha y guarda.

## Decisiones pendientes

1. ¿Opción A o B?
2. ¿Quién modera y en qué plazo?
3. ¿El enlace de escucha es obligatorio? Recomendación: sí.
4. ¿Puede darse de alta quien no está en España?
