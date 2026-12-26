# Encuesta de la landing → Google Sheets

Cada respuesta de la encuesta de `/` (`components/landing/landing-survey.tsx`) llega a
`POST /api/landing-survey`, que:

1. la guarda en `data/landing-survey.jsonl` (copia local, fuera de git), y
2. la envía a un Google Apps Script que añade una fila a tu hoja de cálculo, si existe
   `LANDING_SURVEY_WEBHOOK_URL`.

**En producción la variable es obligatoria.** El disco del servidor se borra en cada despliegue, así que sin
ella la API responde 503 y la encuesta dice que ahora no se pueden recoger respuestas, en vez de perderlas.

## Puesta en marcha (una vez, unos 5 minutos)

**Entra antes en Google con la cuenta corporativa de GresK**, mejor en una ventana de incógnito: la hoja se guarda en el Drive
de la cuenta que la crea, y el script escribe con sus permisos.

1. Crea una hoja de cálculo nueva en Google Sheets, por ejemplo «GresK · Encuesta promotoras».
2. Menú **Extensiones › Apps Script**. Borra lo que haya y pega el código de abajo.
3. Cambia `SECRET` por una cadena larga y aleatoria (por ejemplo, la salida de `openssl rand -hex 24`).
4. **Implementar › Nueva implementación** → tipo **Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
   - Pulsa **Implementar**, autoriza los permisos y copia la URL que termina en `/exec`.
5. En el frontend, añade a `.env.local` (y a las variables del servidor donde se despliegue):

   ```
   LANDING_SURVEY_WEBHOOK_URL=https://script.google.com/macros/s/XXXX/exec
   LANDING_SURVEY_WEBHOOK_SECRET=la-misma-cadena-que-SECRET
   ```

   En Vercel van en *Settings › Environment Variables*, y hay que volver a desplegar.
6. Reinicia `next dev` (las variables de entorno se leen al arrancar).
7. Envía una respuesta de prueba desde la landing y comprueba que aparece en la hoja «Respuestas». Después borra esa fila.

La primera respuesta crea la fila de cabeceras automáticamente. Si cambias el código del
script, vuelve a **Implementar › Gestionar implementaciones › Editar › Nueva versión**:
la URL no cambia.

## Código del Apps Script

```js
const SECRET = 'CAMBIA-ESTO-POR-UNA-CADENA-LARGA'
const SHEET_NAME = 'Respuestas'

const COLUMNS = [
  ['at', 'Fecha'],
  ['ref', 'Promotora (ref)'],
  ['shows', 'Shows al año'],
  ['tools', 'Herramientas actuales'],
  ['pain', 'Lo que más tiempo quita'],
  ['features', 'Top 3 funciones'],
  ['price', 'Precio mensual'],
  ['wantsFeature', '¿Funcionalidad nueva?'],
  ['featureIdea', 'Qué funcionalidad'],
  ['pilot', '¿Piloto?'],
  ['email', 'Correo'],
  ['privacyAccepted', 'Acepta la política de privacidad'],
]

function doPost(e) {
  const data = JSON.parse(e.postData.contents || '{}')
  if (data.secret !== SECRET) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false })).setMimeType(ContentService.MimeType.JSON)
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet()
  const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME)
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(COLUMNS.map(([, title]) => title))
    sheet.setFrozenRows(1)
  }

  const lock = LockService.getScriptLock()
  lock.waitLock(10000)
  try {
    sheet.appendRow(COLUMNS.map(([key]) => {
      const v = data[key]
      if (Array.isArray(v)) return v.join(', ')
      return v == null ? '' : String(v)
    }))
  } finally {
    lock.releaseLock()
  }

  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON)
}
```

## Notas

- Si el script falla o la URL está mal, la API responde 502 y la encuesta muestra
  «No se pudo enviar»; la respuesta sí queda en `data/landing-survey.jsonl`.
- `?ref=nombre` en el enlace que envías a cada promotora rellena la columna «Promotora (ref)».
- Si ya tenías la hoja, añade a mano la última cabecera («Acepta la política de privacidad») y publica la
  versión nueva del script. Sin ese cambio todo sigue funcionando, solo que esa columna no aparece.
- El correo solo se acepta con la casilla de la política de privacidad marcada; lo comprueba también la API.
- Contra el spam: un campo trampa invisible (si llega relleno, se responde que sí y no se guarda) y un máximo
  de 5 envíos por IP cada 10 minutos. El recuento vive en la memoria de cada instancia. La IP es la última de
  `X-Forwarded-For`, la que añade el proxy de delante.
