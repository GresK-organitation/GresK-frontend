import assert from "node:assert/strict"
import { beforeEach, mock, test } from "node:test"

// Cada test estrena módulos: la sesión vive en variables del módulo.
let n = 0
const fresh = async () => {
  const session = await import(`./session.ts?${++n}`)
  return session as typeof import("./session.ts")
}

const jwt = (seconds: number, id = "x") => {
  const payload = { sub: "cuenta", jti: id, exp: Math.floor(Date.now() / 1000) + seconds }
  return `h.${btoa(JSON.stringify(payload))}.f`
}

type Handler = (url: string, init: RequestInit) => Response | Promise<Response>
let calls: string[] = []
const backend = (handler: Handler) => {
  mock.method(globalThis, "fetch", async (url: string, init: RequestInit = {}) => {
    calls.push(url.replace(/^.*\/api\/v1/, ""))
    return handler(url, init)
  })
}
const token = (value: string) => new Response(JSON.stringify({ token: value }), { status: 200 })

beforeEach(() => {
  mock.restoreAll()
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

  assert.deepEqual(tokens, [good, good, good])
  assert.deepEqual(calls, ["/auth/refresh"])
  assert.equal(credentials, "include")
})

test("un token a punto de caducar se renueva antes de usarlo", async () => {
  const next = jwt(900, "nuevo")
  backend(() => token(next))
  const session = await fresh()
  session.startSession(jwt(10))

  assert.equal(await session.currentToken(), next)
})

test("sin sesión no se vuelve a preguntar en cada petición", async () => {
  backend(() => new Response(null, { status: 401 }))
  const session = await fresh()

  assert.equal(await session.currentToken(), null)
  assert.equal(await session.currentToken(), null)
  assert.equal(session.hasNoSession(), true)
  assert.deepEqual(calls, ["/auth/refresh"])
})

test("si el backend falla al renovar, la sesión no se da por cerrada", async () => {
  backend(() => new Response(null, { status: 503 }))
  const session = await fresh()

  assert.equal(await session.currentToken(), null)
  assert.equal(session.hasNoSession(), false)
})

test("tras un 401 usa el token que ya ha renovado otra petición", async () => {
  backend(() => assert.fail("no hace falta renovar"))
  const session = await fresh()
  const old = jwt(900, "viejo")
  const current = jwt(900, "actual")
  session.startSession(current)

  assert.equal(await session.tokenAfterRejection(old), current)
})

test("salir borra el token al momento y avisa al backend", async () => {
  backend(() => new Response(null, { status: 204 }))
  const session = await fresh()
  const seen: (string | null)[] = []
  session.onSessionChange((t) => seen.push(t))
  const good = jwt(900)
  session.startSession(good)

  await session.endSession()

  assert.deepEqual(seen, [good, null])
  assert.deepEqual(calls, ["/auth/logout"])
  assert.equal(await session.currentToken(), null)
})
