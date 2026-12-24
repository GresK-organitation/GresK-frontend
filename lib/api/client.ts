import type { FieldProblem, ProblemDetail } from "./types/error.ts"
import { API_BASE_URL, currentToken, hasNoSession, tokenAfterRejection } from "./session.ts"

export { API_BASE_URL, decodeJwtPayload } from "./session.ts"

/**
 * Todo lo que puede fallar al hablar con el backend: una respuesta 4xx o 5xx, o no haber podido llegar a él
 * (`status` 0 y `code` `NETWORK_ERROR`). `message` es siempre un texto que se puede enseñar.
 */
export class ApiError extends Error {
  readonly status: number
  /** Código estable del error (`TICKETS_SOLD_OUT`…), si el backend lo manda. */
  readonly code?: string
  /** Explicación del backend, tal cual llega. */
  readonly detail?: string
  /** Campos que no han pasado la validación. */
  readonly errors: FieldProblem[]
  /** Identificador de la petición en los logs del backend. */
  readonly traceId?: string

  constructor(status: number, message: string, problem: ProblemDetail = {}) {
    super(friendlyMessage(status, message))
    this.name = "ApiError"
    this.status = status
    this.code = problem.code
    this.detail = problem.detail
    this.errors = problem.errors ?? []
    this.traceId = problem.traceId
  }
}

/** Códigos que no dicen nada concreto: para ellos se usan los textos de `friendlyMessage`. */
const GENERIC_CODES = new Set(["AUTHENTICATION_REQUIRED", "ACCESS_DENIED", "RESOURCE_NOT_FOUND", "INTERNAL_ERROR"])

/** Error de una respuesta no-OK. `fallback` es el texto si el backend no explica el motivo. */
export async function apiError(res: Response, fallback: string): Promise<ApiError> {
  const body: ProblemDetail = (await res.json().catch(() => null)) ?? {}
  return new ApiError(res.status, messageOf(res.status, body, fallback), body)
}

function messageOf(status: number, body: ProblemDetail, fallback: string): string {
  const generic = body.code !== undefined && GENERIC_CODES.has(body.code)
  // Los formularios que no marcan cada campo enseñan solo el mensaje: tiene que decir qué falla.
  if (body.errors?.length) return body.errors.map((e) => `${e.field}: ${e.message}`).join(", ")
  const explained = generic ? undefined : body.detail
  if (explained) return explained
  return hasFriendlyMessage(status) ? "" : fallback
}

/** Mensaje de validación de un campo, para enseñarlo junto a su control. */
export function fieldError(error: unknown, field: string): string | null {
  if (!(error instanceof ApiError)) return null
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

/** `fetch` contra el backend. Si no se puede llegar a él lanza un `ApiError` con un texto que se entiende. */
async function send(path: string, options: RequestInit, token: string | null = null): Promise<Response> {
  const headers = new Headers(options.headers)
  if (token) headers.set("Authorization", `Bearer ${token}`)
  if (!headers.has("Content-Type") && options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json")
  }
  try {
    return await fetch(`${API_BASE_URL}${path}`, { ...options, headers })
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause
    throw new ApiError(0, "No hay conexión con el servidor. Inténtalo de nuevo en un momento.", { code: "NETWORK_ERROR" })
  }
}

/** Petición sin sesión: lo público, también desde componentes de servidor. */
export const publicFetch = (path: string, options: RequestInit = {}): Promise<Response> => send(path, options)

/**
 * Petición con el access token de la sesión. Espera a que se recupere al cargar la página y, si el backend responde
 * 401, la renueva y reintenta una vez.
 */
export async function authedFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = await currentToken()
  const res = await send(path, options, token)
  if (res.status !== 401) return res

  const renewed = await tokenAfterRejection(token)
  if (renewed) return send(path, options, renewed)

  if (hasNoSession() && !sessionExpiredNotified) {
    sessionExpiredNotified = true
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
  }
  return res
}

/**
 * La petición habitual: con sesión y JSON de ida y de vuelta. Si falla lanza un `ApiError`; `failure` es el texto
 * para cuando el backend no explica el motivo. Una respuesta sin JSON (204…) devuelve `null`.
 */
export async function request<T = void>(path: string, failure: string, method = "GET", body?: unknown): Promise<T> {
  return payload(await authedFetch(path, { method, body: body === undefined ? undefined : JSON.stringify(body) }), failure)
}

/** Lo mismo sin sesión, para lo que puede ver cualquiera. Es la que usan los componentes de servidor. */
export async function publicRequest<T>(path: string, failure: string): Promise<T> {
  return payload(await publicFetch(path), failure)
}

async function payload<T>(res: Response, failure: string): Promise<T> {
  if (!res.ok) throw await apiError(res, failure)
  const json = res.headers.get("Content-Type")?.includes("json") && res.status !== 204
  return (json ? await res.json() : null) as T
}

/** Permite volver a avisar tras un nuevo inicio de sesión. */
export function resetSessionExpiredNotice() {
  sessionExpiredNotified = false
}
