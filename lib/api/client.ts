export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "https://gresk-backend-sgb7.onrender.com"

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

/** Evento global que avisa de que el token falta o ha caducado (lo escucha el panel). */
export const SESSION_EXPIRED_EVENT = "gresk:session-expired"

function tokenIsMissingOrExpired(token: string | null): boolean {
  if (!token) return true
  const exp = decodeJwtPayload(token)?.exp
  return typeof exp === "number" && exp * 1000 <= Date.now()
}

let sessionExpiredNotified = false

/**
 * Decodifica el payload de un JWT (sin verificar firma).
 * Devuelve el objeto JSON del payload o null si el token es inválido.
 */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".")
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/")
    const json = atob(base64)
    return JSON.parse(json) as Record<string, unknown>
  } catch {
    return null
  }
}

/** Fetch autenticado con Bearer token desde localStorage. */
export async function authedFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = localStorage.getItem("gresk_token")
  const headers = new Headers(options.headers)
  if (token) headers.set("Authorization", `Bearer ${token}`)
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json")
  }
  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers })

  // 401/403 con token ausente o caducado = sesión caducada (no un permiso denegado de verdad).
  if ((res.status === 401 || res.status === 403) && tokenIsMissingOrExpired(token) && !sessionExpiredNotified) {
    sessionExpiredNotified = true
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
  }
  return res
}

/** Permite volver a avisar tras un nuevo inicio de sesión. */
export function resetSessionExpiredNotice() {
  sessionExpiredNotified = false
}
