import { beforeEach, expect, test, vi } from "vitest"

// Cada test estrena módulos: la sesión vive en variables del módulo.
const fresh = async () => {
  vi.resetModules()
  return import("./session")
}

const jwt = (seconds: number, id = "x") => {
  const payload = { sub: "cuenta", jti: id, exp: Math.floor(Date.now() / 1000) + seconds }
  return `h.${btoa(JSON.stringify(payload))}.f`
}

type Handler = (url: string, init: RequestInit) => Response | Promise<Response>
let calls: string[] = []
const backend = (handler: Handler) => {
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    calls.push(url.replace(/^.*\/api\/v1/, ""))
    return handler(url, init)
  })
}
const token = (value: string) => new Response(JSON.stringify({ token: value }), { status: 200 })

beforeEach(() => {
  calls = []
})

test("al cargar recupera la sesión una sola vez aunque la pidan varios, y manda la cookie", async () => {
  const good = jwt(900)
  let credentials: string | undefined
  backend((_, init) => {
    credentials = init.credentials
    return token(good)
  })
  const session = await fresh()

  const tokens = await Promise.all([session.currentToken(), session.currentToken(), session.currentToken()])

  expect(tokens).toEqual([good, good, good])
  expect(calls).toEqual(["/auth/refresh"])
  expect(credentials).toBe("include")
})

test("un token a punto de caducar se renueva antes de usarlo", async () => {
  const next = jwt(900, "nuevo")
  backend(() => token(next))
  const session = await fresh()
  session.startSession(jwt(10))

  expect(await session.currentToken()).toBe(next)
})

test("sin sesión no se vuelve a preguntar en cada petición", async () => {
  backend(() => new Response(null, { status: 401 }))
  const session = await fresh()

  expect(await session.currentToken()).toBeNull()
  expect(await session.currentToken()).toBeNull()
  expect(session.hasNoSession()).toBe(true)
  expect(calls).toEqual(["/auth/refresh"])
})

test("si el backend falla al renovar, la sesión no se da por cerrada", async () => {
  backend(() => new Response(null, { status: 503 }))
  const session = await fresh()

  expect(await session.currentToken()).toBeNull()
  expect(session.hasNoSession()).toBe(false)
})

test("tras un 401 usa el token que ya ha renovado otra petición", async () => {
  backend(() => expect.unreachable("no hace falta renovar"))
  const session = await fresh()
  const old = jwt(900, "viejo")
  const current = jwt(900, "actual")
  session.startSession(current)

  expect(await session.tokenAfterRejection(old)).toBe(current)
})

test("salir borra el token al momento y avisa al backend", async () => {
  backend(() => new Response(null, { status: 204 }))
  const session = await fresh()
  const seen: (string | null)[] = []
  session.onSessionChange((t) => seen.push(t))
  const good = jwt(900)
  session.startSession(good)

  await session.endSession()

  expect(seen).toEqual([good, null])
  expect(calls).toEqual(["/auth/logout"])
  expect(await session.currentToken()).toBeNull()
})
