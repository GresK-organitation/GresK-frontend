import { beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api/client"

const sdk = vi.hoisted(() => ({
  init: vi.fn(),
  captureException: vi.fn(),
  flush: vi.fn(async () => true),
  dedupeIntegration: vi.fn(),
  linkedErrorsIntegration: vi.fn(),
}))
vi.mock("@sentry/nextjs", () => sdk)

/** Módulo recién cargado: guarda el SDK entre llamadas. */
async function reporter() {
  vi.resetModules()
  return (await import("./report")).reportError
}

describe("reportError", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://clave@sentry.test/1")
  })

  it("sin DSN no carga ni manda nada", async () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "")
    await (await reporter())(new Error("x"), "/feed")
    expect(sdk.init).not.toHaveBeenCalled()
  })

  it("arranca el SDK una sola vez, sin recogida automática, y manda la pantalla sin ids", async () => {
    const reportError = await reporter()
    await reportError(new Error("uno"), "/events/7f3a1c02?ref=ana")
    await reportError(Object.assign(new Error("dos"), { digest: "123" }), "/feed")

    expect(sdk.init).toHaveBeenCalledOnce()
    expect(sdk.init).toHaveBeenCalledWith(expect.objectContaining({
      defaultIntegrations: false,
      dataCollection: expect.objectContaining({ userInfo: false, cookies: false, httpHeaders: false }),
      beforeSend: expect.any(Function),
    }))
    expect(sdk.captureException).toHaveBeenNthCalledWith(1, expect.any(Error), { tags: { page: "/events/:id" } })
    expect(sdk.captureException).toHaveBeenNthCalledWith(2, expect.any(Error), { tags: { page: "/feed", digest: "123" } })
  })

  it("no lanza si Sentry falla", async () => {
    sdk.captureException.mockImplementationOnce(() => { throw new Error("bloqueado") })
    await expect((await reporter())(new Error("x"), "/feed")).resolves.toBeUndefined()
  })
})

describe("errores previstos", () => {
  it("descarta los 4xx y los cortes de red, y manda los 5xx con su traceId", async () => {
    vi.clearAllMocks()
    vi.resetModules()
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://clave@sentry.test/1")
    const { reportError } = await import("./report")
    const { ApiError: Fresh } = await import("@/lib/api/client")
    const failure = (status: number) => new (Fresh as typeof ApiError)(status, "x", { traceId: "t-1" })

    await reportError(failure(404), "/feed")
    await reportError(failure(0), "/feed")
    expect(sdk.captureException).not.toHaveBeenCalled()

    await reportError(failure(500), "/feed")
    expect(sdk.captureException).toHaveBeenCalledWith(expect.anything(), { tags: { page: "/feed", traceId: "t-1" } })
  })
})
