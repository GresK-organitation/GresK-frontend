/**
 * Sesión del navegador. El access token vive solo en memoria y dura minutos; lo que la mantiene es el refresh token,
 * en una cookie HttpOnly que este código no puede leer. Se renueva al cargar la página, cuando está a punto de
 * caducar y ante un 401. Más en `docs/AUTH.md`.
 */

import { LANDING_ONLY } from "@/lib/site"

/** Obligatoria, salvo si solo se publica la landing: `next.config.ts` no deja arrancar ni compilar sin ella. */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? ""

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

/** `unknown`: aún no se ha preguntado al backend, o no ha podido contestar. */
type Status = "unknown" | "active" | "none"

/** Se renueva un poco antes de que caduque, para que no lo haga de camino. */
const MARGIN_MS = 30_000
/** Las pestañas comparten la cookie: con dos renovaciones a la vez, el backend creería que la han copiado. */
const LOCK = "gresk-session"

// Solo con la landing no hay backend al que preguntar.
let status: Status = LANDING_ONLY ? "none" : "unknown"
let accessToken: string | null = null
let refreshing: Promise<string | null> | null = null
const listeners = new Set<(token: string | null) => void>()

function set(next: Status, token: string | null) {
  const changed = token !== accessToken
  status = next
  accessToken = token
  if (changed) listeners.forEach((listener) => listener(token))
}

/** Avisa cada vez que cambia el token: al entrar, al renovarlo y al salir. */
export function onSessionChange(listener: (token: string | null) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// ── Entre pestañas ────────────────────────────────────────────────────────────

const tabs = typeof window !== "undefined" && "BroadcastChannel" in window ? new BroadcastChannel(LOCK) : null
if (tabs) {
  tabs.onmessage = ({ data }) => {
    if (data === "logout") set("none", null)
    // Otra pestaña ha entrado, quizá con otra cuenta: esta pide su propio token.
    if (data === "login") {
      status = "unknown"
      refreshSession().catch(() => {})
    }
  }
}

async function exclusive<T>(work: () => Promise<T>): Promise<T> {
  if (typeof navigator === "undefined" || !navigator.locks) return work()
  return await navigator.locks.request(LOCK, work)
}

function post(path: string): Promise<Response> {
  // keepalive: si se cierra la página a medias, la cookie nueva llega igualmente
  return fetch(`${API_BASE_URL}/api/v1/auth/${path}`, { method: "POST", credentials: "include", keepalive: true })
}

// ── Entrar, renovar y salir ───────────────────────────────────────────────────

export function startSession(token: string) {
  set("active", token)
  tabs?.postMessage("login")
}

/**
 * Pide un access token nuevo. Las llamadas simultáneas comparten la misma petición.
 * Devuelve null si no hay sesión; si el backend no puede contestar, lanza y la sesión se queda como estaba.
 */
export function refreshSession(): Promise<string | null> {
  refreshing ??= exclusive(async () => {
    const res = await post("refresh")
    if (res.ok) {
      const { token } = (await res.json()) as { token: string }
      set("active", token)
    } else if (res.status === 401) {
      set("none", null)
    } else {
      throw new Error(`No se pudo renovar la sesión (${res.status})`)
    }
    return accessToken
  }).finally(() => {
    refreshing = null
  })
  return refreshing
}

/** Cierra la sesión aquí al momento y después en el backend. */
export async function endSession(): Promise<void> {
  await refreshing?.catch(() => {})
  set("none", null)
  tabs?.postMessage("logout")
  await exclusive(() => post("logout")).catch(() => {})
}

/** El token con el que hacer una petición, renovado si hace falta. Null si no hay sesión. */
export async function currentToken(): Promise<string | null> {
  if (status === "none") return null
  if (status === "active" && !expiresSoon(accessToken)) return accessToken
  // Si no se puede renovar se sigue sin token: lo público funciona y lo demás explicará su error.
  return refreshSession().catch(() => null)
}

/** Tras un 401 con `rejected`: otro token con el que reintentar, o null si no hay. */
export async function tokenAfterRejection(rejected: string | null): Promise<string | null> {
  if (status === "none") return null
  if (accessToken !== null && accessToken !== rejected) return accessToken
  return refreshSession().catch(() => null)
}

export const hasNoSession = () => status === "none"

function expiresSoon(token: string | null): boolean {
  const exp = token ? decodeJwtPayload(token)?.exp : undefined
  return typeof exp === "number" && exp * 1000 - MARGIN_MS <= Date.now()
}
