# Plan de mejora — CRM de promotora (claridad, vínculos y diseño)

Resultado de probar el CRM como promotora nueva y como Apolo (cuenta de desarrollo con datos de
ejemplo) y de revisar frontend y backend. Fecha: 2026-11-25. Objetivo: que GresK siga siendo
única (editorial, crema/negro/naranja) pero que se entienda sin explicación, al estilo de la
sencillez de Factorial: poco menú, una pantalla de inicio que dice qué hacer hoy, ayuda en el
momento justo y un botón principal por pantalla.

Tamaños: **S** ≈ medio día · **M** ≈ 1–3 días · **L** ≈ 1 semana o más.

## Principios

1. **La producción es el eje.** Contratos, emails, riders, pagos y tareas cuelgan de ella; las
   vistas globales son filtros, no silos.
2. **Un siguiente paso claro** en cada pantalla (un botón principal, lo demás secundario).
3. **Lenguaje de promotora**, no de sistema: "Fecha reservada (opción)", no "Hold"; "Revisar con IA", no
   "Email con error".
4. **Nada falla en silencio.** Un error se ve, se entiende y se puede reintentar.
5. **El naranja `#FF3B00` solo significa "requiere atención".**

## Estado de partida (hallazgos verificados)

Frontend: buscador de la barra superior sin función (`components/promoter/promoter-shell.tsx:173`);
atajo `/` roto (`app/promoter/page.tsx:105` busca `Buscar…` y el placeholder es `BUSCAR EVENTOS…`);
"Dashboard" y "Calendario" activos a la vez; sesión caducada = "Error desconocido"; 87 `catch {}`
silenciosos; dashboard "Ahora" con 12 tarjetas del mismo peso; "Pagos próximos" listando pagos
vencidos hace 12–32 días; "Próximas · 12" con shows de fecha pasada y orden ascendente desde el
más viejo; etapas "3/7" sin explicación; texto mono de 10 px al 40–50 % de opacidad.

Backend: el vínculo es al **Event** (ficha pública), que no existe hasta guardar la ficha; contratos y
bookings con `linked_event_id` sin FK ni comprobación de propiedad; contrato sin forma de
desvincular (`UpdateContractUseCase` solo aplica el vínculo si no es `null`); la IA vincula emails solo si
el hilo ya era conocido; no existe el estado "general".

---

## Fase 0 — Preparación (S)

- [ ] Rama de trabajo y datos de prueba estables (la cuenta Apolo y su seed ya cubren los casos).
- [ ] Definir 5 tareas de prueba para repetir tras cada fase (crear producción, confirmarla, vincular
      un email, ver qué pagos vencen, cerrar un show pasado) y anotar cuántos clics y dudas cuesta cada una.
- [ ] Comprobar dependencias antes de usar componentes: `components/ui/sonner.tsx` y `command.tsx`
      existen, pero `sonner` y `cmdk` no figuran en `package.json` (mismo caso que ya avisa
      `ARCHITECTURE.md` con accordion). Instalarlas o descartarlas.

**Hecho cuando:** hay línea base medible y las dependencias están resueltas.

## Fase 1 — Arreglos rápidos (M, sin cambiar el modelo) — HECHA (2026-11-25)

Notas de lo implementado: avisos propios sin dependencias (`lib/toast.ts`, `components/ui/editorial-toaster.tsx`; no hizo falta `sonner`); buscador `components/promoter/global-search.tsx`; sesión caducada gestionada en `lib/api/client.ts` y `promoter-shell.tsx`; texto secundario ahora ≥ 65 % de opacidad y etiquetas de 11 px (no 12) para no romper maquetas; el segmento "Por cerrar" se calcula en el frontend por fecha, así que la tarea programada del backend no hizo falta; los bookings no se pueden vincular a un evento desde la app (nadie llama a `withLinkedEventId`), eso queda para la Fase 2.

### Frontend
- [ ] **Buscador de la barra superior** funcional (versión inicial: producciones, artistas, contratos).
      Cambiar el placeholder a "Buscar…" y arreglar el atajo `/`.
- [ ] **Menú lateral:** que "Calendario" no se marque junto a "Dashboard" (o convertirlo en una vista real).
- [ ] **Manejo central de errores** en `lib/api/client.ts`: 401/403 → aviso "Tu sesión ha caducado" y
      redirección a login; 5xx → mensaje con reintentar. Sustituir "Error desconocido".
- [ ] **Toasts** para acciones que fallan (completar tarea, aprobar borrador, vincular email…) en lugar de
      `catch {}`. Priorizar las acciones de dinero y envío.
- [ ] **Etiquetas honestas:**
      "Email con error" → "Revisar con IA"; `[ PAGAR ]` → "Ver pago"; "Pagos próximos" → "Pagos pendientes"
      con los vencidos separados; quitar "Email Intelligence Engine" de la bandeja.
- [ ] **Producciones:** orden de próximas por fecha ascendente, pasadas aparte en una sección
      "Por cerrar" ("¿Se celebró? Cierra la producción"); aclarar "Próximos 30 días" frente a "Próximas".
- [ ] **Legibilidad:** mínimo 12 px en texto útil y texto secundario ≥ 65 % de opacidad (contraste AA).
- [ ] **Dashboard "Ahora":** máximo 5 tarjetas visibles ordenadas por impacto (vencidos → holds → cambios →
      emails) con "Ver N más".

### Backend
- [ ] Validar en contratos y bookings que `linkedEventId` exista y sea de la promotora (reutilizar el patrón de
      `LinkEmailToEventUseCase` con `EventInfoPort`).
- [ ] Permitir **desvincular** (valor `null` explícito o endpoint de unlink) en contratos y bookings.
- [ ] Tarea programada que marque como "pendiente de cierre" los shows con fecha pasada y estado
      `CONFIRMADO` o `EN_VENTA`.

**Hecho cuando:** ninguna acción falla sin aviso, el buscador y `/` funcionan, y la lista de producciones
empieza por lo próximo.

## Fase 2 — Modelo de vínculos (L, backend primero) — BACKEND HECHO (2026-11-25)

Implementado: migración `V74` (emails y contratos: `show_id` + `link_status`, backfill solo donde el evento ya
cuelga de un show), `PATCH/DELETE /promoters/me/emails/{id}/link` (producción, evento o "general"),
`PUT /contracts/{id}/link`, `GET /shows/{id}/overview`, `GET /unassigned`, `GET /search?q=`,
`GET /promoters/me/emails/{id}/suggested-shows` (módulo nuevo `overview`) y cliente en `lib/api/overview.ts`.
Diferencias con lo previsto: bookings, tareas de agenda y checklists de rider no ganan `show_id` (los bookings
nunca se vincularon desde la app; tareas y rider ya cuelgan del evento y el expediente los obtiene por ahí);
los emails no se auto-vinculan por sugerencia (solo se sugiere; el vínculo por hilo ya conocido sí rellena la
producción); las transiciones no se bloquean, el expediente devuelve qué falta (`readiness`); vincular o marcar
general un contrato se permite en cualquier estado. Falta la interfaz (cola "Sin asignar", chips de producción,
pestañas del expediente), que va en las Fases 3-4.

Plan original:

- [ ] **Migración:** añadir `show_id` (nulable, FK a `shows`, indexado) a `email_messages`, `contracts`,
      `bookings`, `agenda_entries` y `event_rider_checklists`.
- [ ] **Backfill:** rellenar `show_id` desde `linked_event_id` / `event_id` usando
      `shows.linked_marketplace_event_id`. Lo que no tenga show queda en `NULL` (aparecerá como "Sin asignar").
- [ ] **Estado de vínculo:** columna `link_status` (`UNASSIGNED`, `LINKED`, `GENERAL`) en emails, contratos y
      tareas. "General" saca el elemento de la cola de pendientes.
- [ ] **Vínculo desde el nacimiento de la producción:** poder asociar contrato/email/hold a un show en
      `BORRADOR` u `OPCION_HOLD`, sin esperar a que exista el Event.
- [ ] **Endpoint de expediente** `GET /api/v1/shows/{id}/overview` con contratos, emails, pagos, riders, tareas
      y semáforo de salud en una sola llamada.
- [ ] **Sugerencia de producción para emails** (artista, sala, fechas, hilo anterior) con porcentaje de
      confianza: vincula solo con confianza alta, y propone con un clic en el resto.
- [ ] **Reglas de transición:** `CONFIRMADO` exige contrato firmado; `EN_VENTA` exige sala, ficha y rider.
      Devolver qué falta, no solo un 422.
- [ ] **Búsqueda global** `GET /api/v1/search?q=` (producciones, artistas, contratos, emails) para `⌘K`.
- [ ] Tests de integración de la migración y del backfill con los datos de Apolo.

**Hecho cuando:** desde una producción en borrador se puede ver y crear todo lo suyo, y "Sin asignar" es una
cola real que se puede vaciar.

## Fase 3 — Navegación y sistema de diseño (M, en paralelo con la Fase 2) — HECHA (2026-11-25)

Notas de lo implementado: menú agrupado (Inicio · Producir · Gente · Papeleo · Dinero) y `+ Crear` en `promoter-shell.tsx`;
piel CSS del panel (`data-promoter-ui`) en vez de duplicar primitivas, así la app de usuario no cambia; `HelpTip` y
`lib/glossary.ts`; "Hold" pasa a "Opción" y "Bookings" a "Reservas de fecha"; 129 etiquetas sin corchetes; Bring Them
con la cabecera común. Pendiente de esta fase: `DataTable` (no se construyó porque ninguna pantalla lo usa todavía; entra
en la Fase 4 con la lista de contratos), "Calendario" sigue siendo un ancla del Inicio, y quedan con cuerpo antiguo
`scan`, `events/[id]/quote` y `pending` (solo cambian de menú). Más abajo, el plan original:


- [ ] **Menú agrupado** (≈6 entradas): Inicio · Producir (Producciones, con Calendario y Bookings como vistas) ·
      Gente (Artistas, Directorio, Bring Them) · Papeleo (Contratos, Riders, Emails) · Dinero · Ajustes
      (Integraciones, perfil, sesión). El Escáner pasa a "Modo evento".
- [ ] **Botón global `+ Crear`** en la barra superior (producción, contrato, tarea, artista).
- [ ] **Primitivas** en `components/ui/editorial.tsx`: `PageHeader` (título + un botón principal + pestañas +
      filtros), botones primario/secundario/terciario reales, `DataTable` con vista de tabla para listas
      densas, `StatusChip` unificado, `HelpTip` (`?` con una frase).
- [ ] **Glosario con tooltips:** Hold/Opción, Rider, Liquidación, Gantt, Bring Them, caché.
- [ ] Reparto tipográfico: mono en mayúsculas solo para etiquetas y metadatos; títulos y cuerpo en sans con
      mayúscula normal. Mantener corchetes como detalle de marca, no como botón.
- [ ] Actualizar `docs/DESIGN_SYSTEM.md` con estas reglas.

**Hecho cuando:** todas las páginas de `/promoter/*` comparten la misma cabecera y los mismos botones.

## Fase 4 — Ficha de producción como expediente (L, depende de la Fase 2) — HECHA (2026-11-26)

Notas de lo implementado: `/promoter/shows/[id]` con barra de etapas (`components/promoter/show/show-stage-bar.tsx`), tarjeta
"siguiente paso" con lo que falta (`next-step-card.tsx`, usa `readiness` del expediente y un respaldo local si el backend no
lo devuelve) y ocho pestañas con la pestaña en la URL (`?tab=`); `show-panels.tsx` cubre contratos, emails, técnica, pagos y
tareas; el selector `link-picker.tsx` vincula lo que estaba sin asignar. Nueva página `/promoter/unassigned` ("Sin asignar",
contador en el menú) con la sugerencia de producción por email, selector de producción y botón "General". Chips de producción
y filtro "Producción" en las listas de emails y contratos (`show-chip.tsx`, `show-filter-select.tsx`). El formulario de
contrato nuevo cambia el campo "UUID de evento" por un desplegable de producciones y llega vinculado desde la ficha
(`?showId=`). Producciones pasadas: la ficha pregunta "¿Se celebró?" y el menú de cada tarjeta permite "Descartar". Las tareas
creadas desde la ficha se vinculan al evento (`AgendaEntryModal` acepta `linkedEvent`). Diferencias con lo previsto: no se
construyó `DataTable` (la lista de contratos sigue en tarjetas; se decidirá con uso real); "archivar" es cancelar la producción
(el backend no tiene un estado de archivo); las tareas solo se pueden crear con ficha pública porque la agenda vincula a eventos;
el Calendario sigue siendo un ancla del Inicio. Más abajo, el plan original:


- [ ] Pestañas: Resumen · Cartel y ficha · Contratos · Técnica · Pagos y costes · Emails · Tareas · Actividad.
- [ ] Barra de etapas arriba (Borrador → Opción → Confirmado → En venta → Directo → Liquidado) y **un único botón
      grande** con la siguiente acción y qué falta ("Para confirmar necesitas: sala y contrato firmado").
      Sustituir "3/7" y "Vínculos".
- [ ] Crear contrato, tarea o rider **desde dentro** de la pestaña, ya vinculados.
- [ ] Chip con el nombre de la producción en cada fila de las vistas globales y filtro "Producción".
- [ ] Cola **"Sin asignar"** con sugerencias de la IA y botón "General".
- [ ] Archivar/cerrar producciones (borradores basura, shows celebrados) con acción visible.

**Hecho cuando:** una promotora gestiona un show de principio a fin sin salir de su ficha.

## Fase 5 — Inicio "Hoy" y primeros pasos (M, depende de la Fase 1) — HECHA (2026-11-26)

Notas de lo implementado: el Inicio abre con saludo y una frase ("8 cosas urgentes que revisar hoy" / "Nada urgente"),
accesos rápidos (`quick-actions.tsx`: una acción principal y tres secundarias), el bloque **Primeros pasos**
(`dashboard/getting-started.tsx`: Gmail, primer artista, primera producción, primer contrato; progreso; se oculta al
completarlo o con "Ocultar"; no se pinta si algún dato no carga) y "Lo que necesita tu atención" (máx. 5, con "Ver N más"),
seguido del resumen con etiquetas claras, agenda/calendario/bandeja y el resto. En una cuenta nueva el bloque de atención ya no
dice "Todo al día" sino que invita a empezar; `EmptyBlock` admite una `action` y la usan "Shows activos" y "Producciones".
"Personalizar" pasa a ser un enlace discreto con una explicación. Diferencias: el paso "completar perfil" se descartó porque
no hay pantalla de edición del perfil de promotora; el paso "añadir una sala" también, porque la lista de salas incluye las
verificadas por GresK y se daría por hecho en cuentas nuevas (la sala se elige al crear la producción). La cuenta nueva no se
pudo recorrer en pantalla (probado con Apolo, que tiene 3 de 4 pasos hechos). Más abajo, el plan original:


- [ ] Inicio: saludo con nombre, columna "Lo que necesita tu atención" (máx. 5), accesos rápidos y resumen con
      etiquetas claras. Calendario y cifras debajo.
- [ ] **Checklist de primeros pasos** con progreso: perfil, Gmail, una sala, un artista, primera producción.
- [ ] **Estados vacíos con acción** ("Aún no tienes producciones · Crear la primera"). Quitar el "Todo al día"
      falso cuando la cuenta está vacía.
- [ ] Simplificar el panel "Personalizar" (queda como opción avanzada).

## Fase 6 — Búsqueda y atajos (M, depende de la Fase 2) — HECHA (2026-11-26)

Notas de lo implementado: paleta de comandos propia (sin `cmdk`, que no está instalado) en `command-palette.tsx`: se abre con
⌘K / Ctrl+K, `/` o `C` (modo crear) y mezcla acciones (crear, ir a, atajos, cerrar sesión) con la búsqueda del servidor
(producciones, artistas, contratos, emails); el campo de la barra superior pasó a ser un botón que la abre. Atajos globales y su
ayuda (`?`) en `promoter-commands.tsx`: ⌘K, `/`, `C`, `N` (nueva tarea; en el Inicio la gestiona la propia página), `?`, Esc; la
ayuda sale de la misma lista que se usa para documentarlos. Vistas guardadas (`saved-views.tsx`) en Producciones (Esta semana,
Opciones por caducar, Requieren atención, Por cerrar), Emails (Sin asignar, Cambios, Con error) y Contratos (Borradores, Enviados
sin firmar, Sin asignar), más las que guarda cada promotora (hasta 8 por lista, en el navegador). Diferencias: "Mis vencidos" no se
hizo porque los pagos vencidos no son una lista filtrable hoy (viven en el Inicio y en Finanzas); las vistas guardadas no se
sincronizan entre navegadores. Más abajo, el plan original:


- [ ] Paleta `⌘K`: buscar y ejecutar acciones ("Nueva producción", "Ir a contratos").
- [ ] Atajos documentados (`N` tarea, `/` buscar, `C` crear).
- [ ] Vistas guardadas en listas ("Mis vencidos", "Esta semana").

## Fase 7 — Pulido y medición (M) — HECHA (2026-11-26)

Notas de lo implementado:
- **Modo evento** (`/promoter/scan`, antes "Escáner de entrada"): elige solo el show en directo o el más cercano a esta hora (con
  selector si hay varios), y reúne en una pantalla el aforo en directo, el escáner con resultado grande y vibración, el código
  manual, las últimas lecturas y los contactos clave (sala y artistas, con enlaces `tel:` y `mailto:`). La cámara no se pudo probar
  en el panel del navegador (la bloquea); el resto sí, en móvil.
- **Accesibilidad:** enlace "Saltar al contenido"; `modal-a11y.tsx` da a todos los modales del panel `role="dialog"`, título,
  foco dentro, Tab atrapado, Esc que pulsa "Cerrar"/"Cancelar" y foco devuelto a quien lo abrió; texto con poca opacidad y grises
  claros subidos a contraste AA (≥ 4,5:1) en 28 archivos.
- **Móvil y tablet:** revisados Inicio, Producciones, ficha, Sin asignar, Reservas, Modo evento (375 px) y Contratos (768 px); el
  único desborde lateral era el cronograma del Inicio (corregido).
- **Error encontrado y corregido:** "Reservas de fecha" daba 403 porque el frontend pedía `/api/v1/bookings` sin `from` ni `to`
  y el backend los exige (el parámetro que falta acaba enmascarado como 403). `getBookings` manda ahora por defecto desde hace
  un año hasta dentro de dos.

**Las cinco tareas (comparación honrada).** En la Fase 0 no se llegó a medir una línea base, así que los "antes" son
estimaciones leídas del código y de lo visto al principio, y los "ahora" son los pasos de la interfaz actual:

| Tarea | Antes | Ahora |
|---|---|---|
| Crear una producción | Botón del menú → formulario | `+ Crear` (o `C`) → formulario; la tarjeta de primeros pasos lo ofrece a una cuenta nueva |
| Confirmarla | Abrir la ficha y buscar entre cuatro botones iguales; el desactivado no decía por qué | Un botón grande y, debajo, qué falta para poder pulsarlo |
| Vincular un email | Solo desde el detalle del email o un selector del Inicio, sin sugerencias | "Sin asignar": un clic en la sugerencia, el selector o "General"; también desde la pestaña Emails de la ficha |
| Ver qué pagos vencen | Sección 04 del Inicio, tras bajar mucho, titulada "próximos 14 días" aunque estaban vencidos | Arriba, en "Lo que necesita tu atención", y en "Pagos pendientes" separados en vencidos y próximos; pestaña Pagos de cada ficha |
| Cerrar un show pasado | Sin aviso: había que adivinar que tocaba "Iniciar ejecución" y luego "Finalizar" | Pestaña "Por cerrar" y, en la ficha, "¿Se celebró?" con "Sí, se celebró" (hace los dos pasos) o "Descartar" |

Falta, para medir de verdad: cronometrar a 3-5 promotoras reales haciendo estas cinco tareas antes y después, y repetirlo tras
cada cambio grande. Más abajo, el plan original:


- [ ] Accesibilidad: foco visible, contraste AA, navegación por teclado en el menú y modales.
- [ ] **Modo evento** (móvil): escáner, aforo en directo y contactos clave en una sola pantalla.
- [ ] Revisar `/promoter/*` en móvil y tablet.
- [ ] Repetir las 5 tareas de la Fase 0 y comparar.

---

## Dependencias y paralelización

```
Fase 0 ──► Fase 1 ───────────────────────────► Fase 5
        └► Fase 2 (backend) ──► Fase 4 ──► Fase 6 ──► Fase 7
        └► Fase 3 (frontend) ─────┘
```

Fase 2 y Fase 3 pueden avanzar a la vez en sesiones separadas (backend y frontend tocan archivos distintos).
Fase 1 y Fase 3 comparten archivos de la barra y el menú, así que van en orden.

## Ideas adicionales (no pedidas, para decidir)

1. **Equipo y permisos:** hoy una cuenta es una persona. Varias promotoras tienen coordinador/a, producción y
   administración; roles (admin, producción, finanzas) y "asignado a".
2. **Registro de actividad por producción** (quién cambió qué y cuándo), útil para auditar contratos y pagos.
3. **Centro de notificaciones** (campana) en vez de depender solo de que abra el dashboard.
4. **Deshacer** tras archivar, vincular o aprobar, y autoguardado en los formularios largos.
5. **Plantillas de producción** ("Concierto de sala", "Festival") que precarguen checklist, costes y contratos.
6. **Exportar** (PDF y CSV) de liquidaciones, hoja de ruta del show y lista de pagos para la gestoría.
7. **Acciones en bloque** en listas (archivar varios borradores, vincular varios emails).
8. **Datos de demostración limpios** y un modo "sandbox" para enseñar la app sin mezclar con datos reales.
9. **Feedback dentro de la app** (botón "¿Algo confuso?") y analítica de uso para ver dónde se atascan.
10. **Autenticación:** `docs/AUTH.md` indica que no hay guards de ruta; con el backend ya devolviendo 403, conviene
    proteger `/promoter/*` en el cliente y redirigir según rol y estado de aprobación.

## Decisiones tomadas (2026-11-25)

1. **Nombre:** "Producción" en toda la interfaz; "Show" y "Event" solo como términos internos del backend.
2. **Datos antiguos sin producción:** quedan sin vínculo en la cola "Sin asignar" (con sugerencias de la IA);
   la promotora los asigna o los marca "General". Nada se vincula automáticamente en la migración.
3. **Contratos de varias fechas:** fuera de la primera versión (un vínculo principal + opcional
   "relacionado con" más adelante). Pendiente de confirmar, es el valor por defecto.
4. **Tipografía:** mono en mayúsculas solo para metadatos y estados; menú, títulos y botones en sans normal.
5. **Equipo y permisos:** siguiente ronda, no entra en este plan.

## Riesgos

- La Fase 2 toca migraciones y casi todos los listados: probar el backfill con datos reales antes de aplicar.
- Reglas estrictas de transición (contrato firmado para confirmar) pueden frenar a quien negocia por teléfono:
  permitir "confirmar sin contrato" con aviso y motivo.
- Cambiar nombres y menú desorienta a quien ya usa la app: avisar con un pequeño mensaje "Qué hay de nuevo".
