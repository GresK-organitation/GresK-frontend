import { API_BASE_URL, currentToken, hasNoSession, tokenAfterRejection } from "./session.ts"

export { API_BASE_URL, decodeJwtPayload } from "./session.ts"

/** Un campo que no ha pasado la validación del backend. */
export interface FieldProblem {
  field: string
  message: string
}

/** Cuerpo de los errores del backend: ProblemDetail (RFC 9457) con los campos extra de GresK. */
interface ProblemDetail {
  detail?: string
  code?: string
  errors?: FieldProblem[]
  traceId?: string
  /** Formato de las rutas mock de `app/api`. */
  error?: string
}

/**
 * Error lanzado cuando el backend responde con un status no-OK (4xx, 5xx).
 * Distinguible de los errores de red (TypeError) para manejarlos por separado.
 */
export class ApiException extends Error {
  readonly status: number
  /** Código estable del error (`TICKETS_SOLD_OUT`…), si el backend lo manda. */
  readonly code?: string
  /** Campos que no han pasado la validación. */
  readonly errors: FieldProblem[]
  /** Identificador de la petición en los logs del backend. */
  readonly traceId?: string

  constructor(status: number, message: string, extra: Pick<ProblemDetail, "code" | "errors" | "traceId"> = {}) {
    super(friendlyMessage(status, message))
    this.name = "ApiException"
    this.status = status
    this.code = extra.code
    this.errors = extra.errors ?? []
    this.traceId = extra.traceId
  }
}

/** Códigos que no dicen nada concreto: para ellos se usan los textos de `friendlyMessage`. */
const GENERIC_CODES = new Set(["AUTHENTICATION_REQUIRED", "ACCESS_DENIED", "RESOURCE_NOT_FOUND", "INTERNAL_ERROR"])

/** Error de una respuesta no-OK. `fallback` es el texto si el backend no explica el motivo. */
export async function apiError(res: Response, fallback: string): Promise<ApiException> {
  const body: ProblemDetail = (await res.json().catch(() => null)) ?? {}
  return new ApiException(res.status, messageOf(res.status, body, fallback), body)
}

function messageOf(status: number, body: ProblemDetail, fallback: string): string {
  const generic = body.code !== undefined && GENERIC_CODES.has(body.code)
  // Los formularios que no marcan cada campo enseñan solo el mensaje: tiene que decir qué falla.
  if (body.errors?.length) return body.errors.map((e) => `${e.field}: ${e.message}`).join(", ")
  const explained = generic ? undefined : body.detail ?? body.error
  if (explained) return explained
  return hasFriendlyMessage(status) ? "" : fallback
}

/** Mensaje de validación de un campo, para enseñarlo junto a su control. */
export function fieldError(error: unknown, field: string): string | null {
  if (!(error instanceof ApiException)) return null
  return error.errors.find((e) => e.field === field)?.message ?? null
}

const hasFriendlyMessage = (status: number) => [401, 403, 404].includes(status) || status >= 500

/**
 * Sustituye los mensajes genéricos ("Error desconocido", vacíos) por textos que la
 * promotora entiende. Un mensaje concreto del backend se respeta tal cual.
 */
function friendlyMessage(status: number, message: string): string {
  const generic = !message || message.trim().toLowerCase() === "error desconocido"
  if (!generic) return message
  if (status === 401) return "Tu sesión ha caducado. Vuelve a iniciar sesión."
  if (status === 403) return "No tienes permiso para hacer esto o tu sesión ha caducado."
  if (status === 404) return "No encontramos lo que buscas."
  if (status >= 500) return "El servidor no responde bien ahora mismo. Inténtalo de nuevo en un momento."
  return "No se pudo completar la acción. Inténtalo de nuevo."
}

/** Evento global que avisa de que no hay sesión o ha caducado (lo escucha el panel). */
export const SESSION_EXPIRED_EVENT = "gresk:session-expired"

let sessionExpiredNotified = false

/**
 * Fetch con el access token de la sesión. Espera a que se recupere al cargar la página y, si el backend responde
 * 401, la renueva y reintenta una vez.
 */
export async function authedFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const send = (token: string | null) => {
    const headers = new Headers(options.headers)
    if (token) headers.set("Authorization", `Bearer ${token}`)
    if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
      headers.set("Content-Type", "application/json")
    }
    return fetch(`${API_BASE_URL}${path}`, { ...options, headers })
  }

  const token = await currentToken()
  const res = await send(token)
  if (res.status !== 401) return res

  const renewed = await tokenAfterRejection(token)
  if (renewed) return send(renewed)

  if (hasNoSession() && !sessionExpiredNotified) {
    sessionExpiredNotified = true
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
  }
  return res
}

/** Permite volver a avisar tras un nuevo inicio de sesión. */
export function resetSessionExpiredNotice() {
  sessionExpiredNotified = false
}
