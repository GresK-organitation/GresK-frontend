import type { Instrumentation } from "next"

/** Errores del servidor de Next: componentes de servidor y rutas de `app/api`. La web no usa el entorno Edge. */
export const onRequestError: Instrumentation.onRequestError = async (error, request) => {
  if (process.env.NEXT_RUNTIME === "edge") return
  const { reportError } = await import("@/lib/monitoring/report")
  await reportError(error, request.path)
}
