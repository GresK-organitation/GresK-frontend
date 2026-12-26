import { ApiError } from "@/lib/api/client"
import { maskPath, scrub } from "./scrub"

type Sentry = typeof import("./sdk")

let sentry: Promise<Sentry> | undefined

/** El SDK se descarga con el primer error: quien no tiene ninguno no paga su peso. */
function load(dsn: string): Promise<Sentry> {
  sentry ??= import("./sdk").then((sdk) => {
    sdk.init({
      dsn,
      environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || "production",
      release: `gresk-frontend@${process.env.NEXT_PUBLIC_APP_VERSION}`,
      // Nada automático: ni rastros de navegación, ni peticiones, ni sesiones. Solo lo que manda `reportError`.
      defaultIntegrations: false,
      integrations: [sdk.dedupeIntegration(), sdk.linkedErrorsIntegration()],
      // `userInfo: false` es también lo que le dice a Sentry que no guarde la IP de quien envía.
      dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
      beforeSend: scrub,
    })
    return sdk
  })
  return sentry
}

/** Un 4xx es una respuesta prevista y un corte de red no es un fallo de GresK: solo interesan los 5xx. */
const isExpected = (error: unknown) =>
  (error instanceof ApiError && error.status < 500) || (error instanceof DOMException && error.name === "AbortError")

/**
 * Manda un error a Sentry si hay `NEXT_PUBLIC_SENTRY_DSN`; si no, no hace nada. Nunca lanza.
 * `path` es la dirección de la pantalla o de la petición: se manda sin ids ni parámetros.
 */
export async function reportError(error: unknown, path: string): Promise<void> {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN
  if (!dsn || isExpected(error)) return
  try {
    const sdk = await load(dsn)
    const tags: Record<string, string> = { page: maskPath(path) }
    if (error instanceof ApiError && error.traceId) tags.traceId = error.traceId
    if (error instanceof Error && "digest" in error && error.digest) tags.digest = String(error.digest)
    sdk.captureException(error, { tags })
    await sdk.flush(2000)
  } catch {
    // Sin conexión o con un bloqueador: avisar del fallo no puede provocar otro.
  }
}
