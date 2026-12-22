import assert from "node:assert/strict"
import { mock, test } from "node:test"
import { apiError, authedFetch, fieldError } from "./client.ts"

const response = (status: number, body?: unknown) =>
  new Response(body === undefined ? "<html>" : JSON.stringify(body), { status })

test("enseña el detalle del ProblemDetail y conserva código y traza", async () => {
  const e = await apiError(
    response(409, { title: "Conflicto", status: 409, detail: "Ya no quedan entradas.", code: "TICKETS_SOLD_OUT", traceId: "abc" }),
    "Error al comprar",
  )
  assert.equal(e.message, "Ya no quedan entradas.")
  assert.equal(e.status, 409)
  assert.equal(e.code, "TICKETS_SOLD_OUT")
  assert.equal(e.traceId, "abc")
})

test("los errores de validación llegan por campo y en el mensaje", async () => {
  const e = await apiError(
    response(400, {
      detail: "Revisa los datos.", code: "VALIDATION_FAILED",
      errors: [{ field: "totalCapacity", message: "debe ser mayor que 0" }],
    }),
    "Error al guardar",
  )
  assert.equal(e.message, "totalCapacity: debe ser mayor que 0")
  assert.equal(fieldError(e, "totalCapacity"), "debe ser mayor que 0")
  assert.equal(fieldError(e, "price"), null)
  assert.equal(fieldError(new Error("red"), "price"), null)
})

test("los códigos genéricos usan los textos de la app", async () => {
  const text = async (status: number, code: string) =>
    (await apiError(response(status, { detail: "Texto del servidor", code }), "Error al cargar")).message
  assert.match(await text(401, "AUTHENTICATION_REQUIRED"), /sesión ha caducado/)
  assert.match(await text(403, "ACCESS_DENIED"), /No tienes permiso/)
  assert.match(await text(404, "RESOURCE_NOT_FOUND"), /No encontramos/)
  assert.match(await text(500, "INTERNAL_ERROR"), /servidor no responde/)
})

test("un 403 o 404 con motivo propio se respeta", async () => {
  const e = await apiError(response(403, { detail: "Este evento es de otra promotora.", code: "EVENT_ACCESS_DENIED" }), "Error")
  assert.equal(e.message, "Este evento es de otra promotora.")
})

test("sin cuerpo legible usa el texto de quien llama, salvo que la app tenga uno mejor", async () => {
  assert.equal((await apiError(response(409), "Error al votar")).message, "Error al votar")
  assert.match((await apiError(response(502), "Error al votar")).message, /servidor no responde/)
})

test("sigue leyendo el formato { error } de las rutas mock", async () => {
  assert.equal((await apiError(response(400, { error: "Falta el nombre" }), "Error")).message, "Falta el nombre")
})

test("ante un 401 renueva la sesión y reintenta una vez con el token nuevo", async () => {
  const sent: string[] = []
  mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/auth/refresh")) return response(200, { token: `token-${sent.length}` })
    sent.push(new Headers(init.headers).get("Authorization") ?? "")
    return response(sent.length === 1 ? 401 : 200, {})
  })

  const res = await authedFetch("/api/v1/algo", { method: "POST", body: "{}" })

  assert.equal(res.status, 200)
  assert.deepEqual(sent, ["Bearer token-0", "Bearer token-1"])
})
