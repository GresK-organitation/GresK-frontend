# Plan: Contratos y riders

Revisión hecha el 2026-11-30 sobre el código de frontend y backend, desde el punto de vista de una promotora.

**Qué está comprobado y qué no.** El fallo de los enlaces públicos se ha reproducido contra el backend local. El resto sale de leer el código. La pantalla no se ha visto funcionando (la sesión del navegador estaba caducada).

## Decisiones tomadas (2026-11-30)

1. **Contratos** y **Riders** son dos entradas separadas del menú.
2. Las plantillas pasan a ser una **lista ordenada de cláusulas**.
3. Rider técnico y hospitalidad se **unen en uno**.
4. **Se firma fuera de la app** y se sube el PDF firmado. No habrá proveedor de firma digital.
5. Los contratos se pueden **personalizar** (logo de la promotora, entre otros). Ver fase 4.

## Estado

- **Fases 0 a 6 hechas (2026-11-30).** Falta probarlo con datos reales y guardarlo en git.
- **Fase 0: hecha (2026-11-30).** 443 tests del backend en verde, incluido `ContractRiderAccessIntegrationTest`. Falta reiniciar el backend local y probar las pantallas a mano.

---

## 1. Diagnóstico

### 1.1 Fallos graves

| # | Fallo | Dónde |
|---|---|---|
| G1 | **Los enlaces públicos no funcionan.** Quien los recibe sin cuenta obtiene un 403 (contrato, rider y hospitality). | `SecurityConfig.java`: las rutas `/public/` no están en `permitAll` |
| G2 | **Una promotora puede leer datos de otra** si conoce el identificador: rider, su PDF, riders de un artista, hospitality y su PDF, checklist de un evento, plantilla de contrato (y generar un PDF con ella). | `GetRiderUseCase`, `GenerateRiderPdfUseCase`, `GetArtistRidersUseCase`, `GetHospitality*`, `GetEventChecklistUseCase`, `GetContractTemplateUseCase`, `RenderContractFromTemplateUseCase` |
| G3 | **Los cambios en "Parte A" no se guardan.** La ficha los envía y el backend los ignora, mostrando "Guardado". | `ContractController.buildUpdateCommand` |
| G4 | **El "PDF con plantilla" no incluye las cláusulas del contrato.** Imprime las que la plantilla lleva escritas dentro. Se puede enviar a firmar un texto distinto del negociado. | `RenderContractFromTemplateUseCase`, `V48` |
| G5 | **Datos que se pierden sin aviso**: condiciones de pago y retención si no hay importe; recinto/hora si no hay recinto ni fecha; datos de la contraparte si no hay nombre; no se puede vaciar un campo; país y residencia fiscal al crear desde plantilla. | `UpdateContractUseCase`, `CreateContractFromTemplate*` |
| G6 | **Editar una cláusula propia solo guarda título y texto.** Categoría, tipos y jurisdicción se ignoran. | `UpdateClauseTemplateUseCase` |
| G7 | **El enlace público de contrato devuelve la ficha entera**, también en borrador, sin caducidad ni forma de revocarlo. | `ContractPublicController`, `ContractResponseMapper` |

### 1.2 La app promete cosas que no hace

- **"Enviar"** solo cambia el estado. No se envía nada a nadie.
- **"Firmar"** solo marca el contrato como firmado.
- **"Iniciar firma"** usa un proveedor simulado. "Entregado" no puede ocurrir en la práctica.
- **El PDF firmado** solo se puede subir cuando ya está marcado como firmado, y no hay forma de descargarlo después.

### 1.3 Jerarquía, ruido y filtros

- El menú dice solo "Contratos"; Riders es una pestaña dentro.
- Contratos tiene 8 cifras, una fila de vistas guardadas, 8 botones de estado y 2 desplegables antes del primer contrato.
- Cada tarjeta tiene hasta 6 botones, casi todos solo con icono.
- Hay 7 estados de cara a la promotora. Si está "Entregado", la lista no deja marcarlo firmado ni cancelarlo.
- No hay buscador. Las cifras solo hablan de contratos.
- Solo hay una ayuda `?`, en Riders.

### 1.4 Creación y edición de contratos

- 6 pasos sin validación (solo el tipo es obligatorio); la Parte A se teclea cada vez.
- Artista y producción solo se pueden elegir con "Desde plantilla".
- La ficha pide **"ID Artista / ID Evento / ID Rider"** como texto (UUID).
- El rider vinculado no aparece en el PDF.
- Los porcentajes de pago no se comprueban (pueden sumar 150 %). La retención se calcula a mano.
- Un contrato enviado no se puede corregir: hay que clonarlo.
- La actividad muestra códigos internos y trozos de UUID; enviar y firmar a mano no quedan registrados.
- Muchos errores se tragan sin mensaje.

### 1.5 Plantillas y cláusulas

- "Plantilla" significa dos cosas: "Desde plantilla" mete las cláusulas del sistema (no las tuyas), y "Plantillas" son textos en Markdown que solo sirven para descargar un PDF.
- El editor pide escribir Markdown y variables `{{partyA.name}}`.
- Las plantillas del sistema no se pueden duplicar para adaptarlas; las propias no se pueden borrar.
- Borrar una cláusula no pide confirmación.

### 1.6 Riders

- **Rider técnico y hospitality son dos objetos sueltos.** El de hospitality no tiene lista, solo se llega desde dentro del editor, no va en el enlace público ni en el checklist.
- **Dos editores distintos**: crear es un formulario por apartados; editar es un asistente de 5 pasos.
- El backend tiene plantillas (banda de rock, DJ set, dúo acústico) que **la app no ofrece**. Nadie empieza con ayuda.
- El checklist solo se puede crear si el show tiene ficha pública, es una copia congelada y no se puede cambiar de rider.
- Editar un rider publicado cambia lo ya compartido sin avisar.
- El número de versión sube al guardar datos generales, pero no al añadir o quitar ítems.
- No se puede borrar ni archivar un rider.

---

## 2. Principios del rediseño

1. Contratos y riders al mismo nivel.
2. Primero lo que necesita acción; el resto, a un clic.
3. Cada tarjeta: un estado, un siguiente paso y un menú `⋯`.
4. La app no dice "enviado" ni "firmado" si no ha pasado.
5. Lo que se ve en pantalla es lo que sale en el PDF.
6. Ayuda donde aparece el término.

---

## 3. Fases

Tamaño orientativo: S (pequeña), M (media), L (grande). Cada fase se puede entregar y probar por sí sola.

### Fase 0 — Arreglar lo roto (M, sobre todo backend) — HECHA

Además de lo previsto se arreglaron fallos que aparecieron al hacerlo:

- Añadir o quitar un ítem de rider (técnico u hospitalidad) dejaba la pantalla mal: el cliente esperaba el rider completo.
- Crear una cláusula propia fallaba siempre (el backend exigía un `code` y una jurisdicción que la app no envía).
- La lista de hospitalidad de un artista no existía en el backend y salía vacía.
- El asistente de "Desde plantilla" sustituía las cláusulas de la plantilla por las añadidas a mano.
- No se podía vincular con seguridad: ahora se rechaza un artista o rider de otra promotora.

Cambio de comportamiento: `PUT /api/v1/contracts/{id}` reemplaza el contenido (un campo vacío se borra). Se conservan si no se envían: `partyA`, `partyB`, `clauses` y `linkedEventId`.

- G1: abrir las tres rutas públicas (solo GET).
- G2: exigir propietaria en todas las lecturas.
- G3 y G5: actualización completa del contrato, que permita vaciar campos.
- G4: ocultar "PDF con plantilla" hasta la fase 4.
- G6: guardar todos los campos de la cláusula.
- G7: respuesta pública reducida, no disponible en borrador ni cancelado.
- Mensaje de error visible en todas las acciones.
- Tests de cada punto, incluido el intento de acceso desde otra promotora.

**Hecho cuando:** un enlace abre en una ventana privada, otra cuenta recibe 403 y lo editado sigue ahí al recargar.

### Fase 1 — Jerarquía y ayuda (S, frontend) — HECHA

- Menú Papeleo: **Contratos** y **Riders** como dos entradas del mismo nivel, y quitar las pestañas internas.
- "+ Crear", paleta `⌘K` y ficha de producción: ofrecer rider igual que contrato.
- Cláusulas y Plantillas se agrupan en un botón secundario **Biblioteca** dentro de Contratos.
- `HelpTip`: que se abra al pasar el cursor, manteniendo clic y teclado (táctil y accesibilidad).
- Glosario nuevo: contrato, tipos de contrato, cláusula, plantilla, rider técnico, hospitalidad, publicar, checklist, firma, versión, retención, enlace público.
- Estados vacíos que explican qué es y qué hacer primero.

### Fase 2 — Listas y filtros (M) — HECHA

**Estados visibles de contrato** (el backend conserva los 7):

| En pantalla | Incluye | Siguiente paso |
|---|---|---|
| Borrador | DRAFT | Revisar y enviar |
| Pendiente de firma | SENT, DELIVERED | Registrar firma |
| Firmado | SIGNED | Ver pagos |
| Cerrado | ARCHIVED, CANCELLED, VOIDED (oculto por defecto) | — |

**Cabecera de Contratos:** se quitan las 8 cifras. Quedan 4 pestañas con contador (Todos · Borrador · Pendiente de firma · Firmado), un buscador (referencia, artista, contraparte, producción) y un botón **Filtros** (tipo, producción, ver cerrados). Las vistas guardadas pasan dentro de ese panel.

**Cabecera de Riders:** la misma estructura: Todos · Borrador · Listo, buscador y Filtros (artista).

**Franja "Necesita tu atención"** en cada lista, máximo 3 avisos:
- Contratos: sin firma desde hace N días, pagos vencidos, actuación próxima sin contrato firmado.
- Riders: ítems obligatorios sin confirmar para shows de los próximos 30 días (el backend ya lo calcula), artistas con show y sin rider.

**Tarjetas:** título legible (artista · producción · fecha; la referencia como dato secundario), un botón principal y el resto en `⋯` con texto.

**Backend:** un resumen de lista con nombre de artista y producción, y un solo endpoint de riders de la promotora (hoy es una llamada por artista).

### Fase 3 — Crear y gestionar un contrato (L) — HECHA (2026-11-30)

- **Datos de mi empresa** guardados una vez (migración `V82`), editables desde Biblioteca.
- Alta en 3 pasos: Qué y con quién → Condiciones → Revisar el documento. Autorrelleno desde producción y artista, contrapartes anteriores, cláusulas habituales ya puestas y vista previa.
- Plan de pagos con atajos, importes y aviso si no suma 100 %. Retención sugerida (orientativa, confirmar con asesoría).
- Ficha con progreso, un botón principal, autoguardado, "qué falta para enviarlo" y selectores con nombre.
- "Volver a borrador" guardando versión; comparación de versiones; actividad en lenguaje llano.
- Retirado "Iniciar firma" de la interfaz (se firma fuera). El backend de firma sigue sin usarse.

**Pendiente:** la sala no aporta datos fiscales al autorrelleno; "Marcar como enviado" solo se comprueba en pantalla, no en el servidor.

### Fase 4 — Plantillas, cláusulas y personalización (L) — HECHA (2026-11-30)

- Plantilla = tipo + cláusulas en orden + plan de pagos, jurisdicción y aspecto (migración `V83`). Cuatro de serie; duplicar, "Guardar como plantilla" desde un contrato y borrado con confirmación.
- Datos entre corchetes ("[Recinto]") que se insertan desde un desplegable y se sustituyen en vista previa, PDF y enlace público. La lista está duplicada en `ContractTokens.java` y `contract/tokens.ts`.
- Marca: logo (PNG/JPG ≤ 500 KB, guardado en la base), color y pie. Cada contrato guarda su copia. El logo sale también en el PDF del rider.
- Un solo generador de PDF. Retirado el editor Markdown; las plantillas propias antiguas pasan a plantilla de una cláusula y `contract_templates` queda como respaldo.

**Pendiente:** ordenar cláusulas arrastrando (hoy con flechas); revisión legal de las cláusulas de serie; borrar logos que ya no use ningún contrato.

### Fase 5 — Riders (L) — HECHA (2026-11-30)

- Un solo rider con apartados **Técnico** y **Hospitalidad**: mismo enlace, PDF (con plano de escenario) y checklist. Migración `V80__unify_riders.sql`; las tablas `hospitality_*` quedan como respaldo.
- Editor único con guardado automático. Alta desde plantilla, copia de un rider del artista o en blanco.
- Ítems editables y con sugerencias.
- "Marcar como listo" explica qué falta.
- El checklist avisa de lo que ha cambiado en el rider, se actualiza o cambia de rider conservando lo confirmado.
- Riders archivables.

**Pendiente de esta fase:**
- Checklist desde la producción sin exigir ficha pública (el checklist y sus avisos cuelgan del evento).
- Historial de versiones del rider (hoy hay aviso de cambios, no historial).
- Borrar las tablas `hospitality_*` cuando la migración esté validada.

### Fase 6 — Enviar y registrar la firma (M) — HECHA (2026-11-30)

- Envío de contratos y riders desde el Gmail de la promotora, con PDF, enlace o ambos. Un borrador pasa a enviado solo si el correo sale.
- Enlaces públicos con caducidad (30 días por defecto), anulables y con número de visitas (migración `V84`). Los repartidos antes no caducan.
- PDF firmado: subirlo marca el contrato como firmado; se descarga con un enlace temporal. Revisado igual que los adjuntos (tipo real y antivirus).
- Retirado el código de firma digital (las tablas se conservan).

**Para producción:** configurar `FRONTEND_PUBLIC_URL` (va en los enlaces de los correos), almacenamiento S3 y activar el antivirus.

---

## 4. Ideas adicionales

| Idea | Qué aporta | Fase |
|---|---|---|
| Rider como anexo del contrato (PDF único) | Lo que se firma incluye lo que hay que poner | 5 |
| Coste del rider (alquileres y hospitalidad) en el P&L del show | Ver cuánto cuesta cumplirlo | 5 |
| Pedir presupuesto a proveedores desde los ítems en alquiler | Aprovecha el Directorio | 5 |
| Enlace para que el mánager acepte o rechace sustituciones | Menos correos | 6 |
| Recordatorios de contratos sin firma | Nada se queda olvidado | 6 |
| Comparar el rider con la ficha técnica de la sala (medidas, tomas) | Detecta problemas antes del show | 5 |
| Aviso de exclusividad territorial entre contratos | Evita incumplimientos | Posterior |
| Importar un rider o contrato en PDF con ayuda de IA, con revisión | Ahorra teclear | Posterior |

---

## 5. Orden recomendado

**Orden:** 0 → 1 → 2 → 5 → 3 → 4 → 6. La fase 0 no debería esperar. Las fases 1 y 2 resuelven lo que se ha pedido sobre jerarquía, saturación y filtros. Riders va antes que el nuevo asistente de contratos porque es donde la experiencia está más incompleta.
