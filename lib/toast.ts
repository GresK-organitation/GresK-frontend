/**
 * Avisos efímeros sin dependencias: `toast.error("…")` desde cualquier sitio (también fuera de
 * componentes) y `<EditorialToaster />` los pinta. Se transmite por un evento de `window`.
 */
export type ToastKind = "error" | "success" | "info"

export interface ToastDetail {
  id: string
  kind: ToastKind
  message: string
}

export const TOAST_EVENT = "gresk:toast"

let lastMessage = ""
let lastAt = 0

function emit(kind: ToastKind, message: string) {
  if (typeof window === "undefined") return
  // Evita avisos idénticos seguidos (p. ej. varias peticiones fallando a la vez).
  if (message === lastMessage && Date.now() - lastAt < 2000) return
  lastMessage = message
  lastAt = Date.now()
  const detail: ToastDetail = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, kind, message }
  window.dispatchEvent(new CustomEvent<ToastDetail>(TOAST_EVENT, { detail }))
}

export const toast = {
  error: (message: string) => emit("error", message),
  success: (message: string) => emit("success", message),
  info: (message: string) => emit("info", message),
}

/** Texto legible de cualquier error capturado (`ApiException`, `Error` o desconocido). */
export function errorMessage(err: unknown, fallback = "No se pudo completar la acción. Inténtalo de nuevo."): string {
  if (err instanceof Error && err.message) return err.message
  return fallback
}

/** Manejador para `.catch(...)` de cargas auxiliares (listas de artistas, plantillas…): avisa en vez de dejar un desplegable vacío. */
export const loadFailed = (what: string) => () =>
  toast.error(`No se pudieron cargar ${what}. Recarga la página o inténtalo de nuevo.`)
