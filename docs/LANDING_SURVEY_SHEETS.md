# Encuestas de la landing → Google Sheets

La landing tiene dos encuestas, la del público y la de promotoras (`components/landing/landing-surveys.tsx`). Cada respuesta llega a
`POST /api/landing-survey`, que:

1. la guarda en `data/landing-survey.jsonl` (copia local, fuera de git), y
2. la envía a un Google Apps Script que añade una fila a tu hoja de cálculo, en la pestaña «Público» o «Promotoras», si existe
   `LANDING_SURVEY_WEBHOOK_URL`.

**En producción la variable es obligatoria.** El disco del servidor se borra en cada despliegue, así que sin
ella la API responde 503 y la encuesta dice que ahora no se pueden recoger respuestas, en vez de perderlas.

## Puesta en marcha (una vez, unos 5 minutos)

**Entra antes en Google con la cuenta corporativa de GresK**, mejor en una ventana de incógnito: la hoja se guarda en el Drive
de la cuenta que la crea, y el script escribe con sus permisos.

1. Crea una hoja de cálculo nueva en Google Sheets, por ejemplo «GresK · Encuestas».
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
7. Envía una respuesta de prueba de cada encuesta y comprueba que aparecen en las pestañas «Público» y «Promotoras». Después borra esas filas.

La primera respuesta de cada encuesta crea su pestaña y sus cabeceras. Si cambias el código del
script, vuelve a **Implementar › Gestionar implementaciones › Editar › Nueva versión**:
la URL no cambia.

## Código del Apps Script

```js
const SECRET = 'CAMBIA-ESTO-POR-UNA-CADENA-LARGA'

const COMMON = [
  ['lang', 'Idioma'],
  ['email', 'Correo'],
  ['privacyAccepted', 'Acepta la política de privacidad'],
]

const SURVEYS = {
  publico: {
    sheet: 'Público',
    columns: [
      ['at', 'Fecha'],
      ['ref', 'Origen (ref)'],
      ['concerts', 'Conciertos al año'],
      ['discovery', 'Cómo se entera'],
      ['features', 'Top 3 funciones'],
      ['unused', 'Funciones que no usaría'],
      ['wouldUse', '¿Usaría GresK?'],
      ['missing', 'Qué le haría ir a más conciertos'],
      ...COMMON,
    ],
  },
  promotora: {
    sheet: 'Promotoras',
    columns: [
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
      ...COMMON,
    ],
  },
}

const reply = (ok) => ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(ContentService.MimeType.JSON)

function cell(value) {
  if (value == null) return ''
  const text = Array.isArray(value) ? value.join(', ') : String(value)
  return /^[=+\-@]/.test(text) ? "'" + text : text // texto, nunca una fórmula
}

function doPost(e) {
  const data = JSON.parse(e.postData.contents || '{}')
  if (data.secret !== SECRET) return reply(false)
  const survey = SURVEYS[data.audience]
  if (!survey) return reply(false)

  const lock = LockService.getScriptLock()
  lock.waitLock(10000)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet()
    const sheet = ss.getSheetByName(survey.sheet) || ss.insertSheet(survey.sheet)
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(survey.columns.map(([, title]) => title))
      sheet.setFrozenRows(1)
    }
    sheet.appendRow(survey.columns.map(([key]) => cell(data[key])))
  } finally {
    lock.releaseLock()
  }
  return reply(true)
}
```

## Notas

- Si el script falla o la URL está mal, la API responde 502 y la encuesta muestra
  «No se pudo enviar»; la respuesta sí queda en `data/landing-survey.jsonl`.
- `?ref=nombre` en el enlace que envías a cada promotora rellena la columna «Promotora (ref)».
- Las opciones elegidas se guardan siempre en castellano, también las de `/ca`, para poder sumarlas; la columna «Idioma» dice en cuál
  se contestó (`es` o `ca`). Los textos libres llegan tal como se escribieron.
- En catalán, los mismos enlaces con `/ca` delante: `/ca?ref=nombre`, `/ca#opinion-publico`.
- Enlaces directos: `/#opinion-publico` y `/#opinion-promotora`. Un enlace con `?ref=` abre la de promotoras; para el público,
  `/?ref=instagram#opinion-publico`.
- El script guarda como texto lo que empieza por `=`, `+`, `-` o `@`, para que nadie cuele una fórmula en la hoja.
- El correo solo se acepta con la casilla de la política de privacidad marcada; lo comprueba también la API.
- Contra el spam: un campo trampa invisible (si llega relleno, se responde que sí y no se guarda) y un máximo
  de 5 envíos por IP cada 10 minutos. El recuento vive en la memoria de cada instancia. La IP es la última de
  `X-Forwarded-For`, la que añade el proxy de delante.
