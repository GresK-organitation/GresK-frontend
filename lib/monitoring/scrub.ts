import type { ErrorEvent, StackFrame } from "@sentry/nextjs"

const EMAIL = /([A-Za-z0-9])[A-Za-z0-9._%+-]*@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g
const JWT = /\beyJ[\w-]+\.[\w-]+\.[\w-]*/g
const CREDENTIALS = /\b(bearer|basic)\s+[\w.~+/=-]{8,}/gi
const URL_IN_TEXT = /https?:\/\/[^\s"'<>)]+/g

/** Ids, llaves de enlaces compartidos y códigos: todo tramo con cifras o demasiado largo para ser una palabra. */
const isKey = (segment: string) => /\d/.test(segment) || segment.length > 24

/** `/promoter/contracts/7f3a…?firmante=ana` → `/promoter/contracts/:id`. */
export function maskPath(path: string): string {
  return path.split(/[?#]/)[0].split("/").map((segment) => (isKey(segment) ? ":id" : segment)).join("/")
}

/** Un fichero del servidor o compilado se deja: su nombre lleva un código, y sin él no se sabe qué línea ha fallado. */
function maskUrl(url: string): string {
  const [, origin, path] = /^(https?:\/\/[^/]*)(.*)$/.exec(url.split(/[?#]/)[0]) ?? []
  if (origin === undefined || path.startsWith("/_next/")) return url.split(/[?#]/)[0]
  return origin + maskPath(path)
}

export function maskText(text: string): string {
  return text
    .replace(URL_IN_TEXT, maskUrl)
    .replace(EMAIL, "$1***@$2")
    .replace(CREDENTIALS, "$1 ***")
    .replace(JWT, "***")
}

const maskFrame = ({ filename, function: fn, lineno, colno, in_app, module }: StackFrame): StackFrame => ({
  filename: filename && maskUrl(filename),
  function: fn,
  lineno,
  colno,
  in_app,
  module,
})

/**
 * Lo único que sale hacia Sentry: qué ha fallado, dónde y en qué versión. Se copia lo permitido en vez de borrar lo
 * prohibido, así que un dato nuevo del SDK no se cuela. Ni usuario, ni IP, ni cabeceras, ni cookies, ni parámetros.
 */
export function scrub(event: ErrorEvent): ErrorEvent {
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: event.platform,
    level: event.level,
    environment: event.environment,
    release: event.release,
    sdk: event.sdk,
    tags: event.tags,
    debug_meta: event.debug_meta,
    message: event.message && maskText(event.message),
    exception: event.exception && {
      values: event.exception.values?.map(({ type, value, mechanism, stacktrace }) => ({
        type,
        value: value && maskText(value),
        mechanism: mechanism && { type: mechanism.type, handled: mechanism.handled },
        stacktrace: stacktrace && { frames: stacktrace.frames?.map(maskFrame) },
      })),
    },
  }
}
