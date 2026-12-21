export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "https://gresk-backend-sgb7.onrender.com"

/**
 * Error lanzado cuando el backend responde con un status no-OK (4xx, 5xx).
 * Distinguible de los errores de red (TypeError) para manejarlos por separado.
 */
export class ApiException extends Error {
  constructor(
    public readonly status: number,
    message: string,
    /** Código estable del error (`TICKETS_SOLD_OUT`…), si el backend lo manda. */
    public readonly code?: string,
  ) {
    super(friendlyMessage(status, message))
    this.name = "ApiException"
  }
}

/** Error de una respuesta no-OK: entiende ProblemDetail (`detail`, `code`) y el formato antiguo (`error`). */
export async function apiError(res: Response, fallback: string): Promise<ApiException> {
  const body = await res.json().catch(() => null)
  return new ApiException(res.status, body?.detail ?? body?.error ?? fallback, body?.code)
}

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
