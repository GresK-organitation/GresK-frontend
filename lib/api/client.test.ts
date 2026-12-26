import { expect, test, vi } from "vitest"
import { apiError, authedFetch, fieldError, publicFetch, request } from "./client"

const response = (status: number, body?: unknown) =>
  new Response(body === undefined ? "<html>" : JSON.stringify(body), { status })

test("enseña el detalle del ProblemDetail y conserva código y traza", async () => {
  const e = await apiError(
    response(409, { title: "Conflicto", status: 409, detail: "Ya no quedan entradas.", code: "TICKETS_SOLD_OUT", traceId: "abc" }),
    "Error al comprar",
  )
  expect(e.message).toBe("Ya no quedan entradas.")
  expect(e.status).toBe(409)
  expect(e.code).toBe("TICKETS_SOLD_OUT")
  expect(e.traceId).toBe("abc")
})

test("los errores de validación llegan por campo y en el mensaje", async () => {
  const e = await apiError(
    response(400, {
      detail: "Revisa los datos.", code: "VALIDATION_FAILED",
      errors: [{ field: "totalCapacity", message: "debe ser mayor que 0" }],
    }),
    "Error al guardar",
  )
  expect(e.message).toBe("totalCapacity: debe ser mayor que 0")
  expect(fieldError(e, "totalCapacity")).toBe("debe ser mayor que 0")
  expect(fieldError(e, "price")).toBeNull()
  expect(fieldError(new Error("red"), "price")).toBeNull()
})

test("los códigos genéricos usan los textos de la app", async () => {
  const text = async (status: number, code: string) =>
    (await apiError(response(status, { detail: "Texto del servidor", code }), "Error al cargar")).message
  expect(await text(401, "AUTHENTICATION_REQUIRED")).toMatch(/sesión ha caducado/)
  expect(await text(403, "ACCESS_DENIED")).toMatch(/No tienes permiso/)
  expect(await text(404, "RESOURCE_NOT_FOUND")).toMatch(/No encontramos/)
  expect(await text(500, "INTERNAL_ERROR")).toMatch(/servidor no responde/)
})

test("un 403 o 404 con motivo propio se respeta", async () => {
  const e = await apiError(response(403, { detail: "Este evento es de otra promotora.", code: "EVENT_ACCESS_DENIED" }), "Error")
  expect(e.message).toBe("Este evento es de otra promotora.")
})

test("sin cuerpo legible usa el texto de quien llama, salvo que la app tenga uno mejor", async () => {
  expect((await apiError(response(409), "Error al votar")).message).toBe("Error al votar")
  expect((await apiError(response(502), "Error al votar")).message).toMatch(/servidor no responde/)
})

test("ante un 401 renueva la sesión y reintenta una vez con el token nuevo", async () => {
  const sent: string[] = []
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/auth/refresh")) return response(200, { token: `token-${sent.length}` })
    sent.push(new Headers(init.headers).get("Authorization") ?? "")
    return response(sent.length === 1 ? 401 : 200, {})
  })

  const res = await authedFetch("/api/v1/algo", { method: "POST", body: "{}" })

  expect(res.status).toBe(200)
  expect(sent).toEqual(["Bearer token-0", "Bearer token-1"])
})

test("sin red el error también es un ApiError con un texto que se entiende", async () => {
  vi.stubGlobal("fetch", async () => { throw new TypeError("Failed to fetch") })
  await expect(publicFetch("/api/v1/algo")).rejects.toMatchObject({
    name: "ApiError",
    status: 0,
    code: "NETWORK_ERROR",
    message: expect.stringMatching(/No hay conexión/),
  })
})

test("request devuelve el JSON, y null cuando la respuesta no lo trae", async () => {
  const json = new Response('{"id":"1"}', { headers: { "Content-Type": "application/json" } })
  const replies = [json, new Response(null, { status: 204 }), new Response("")]
  vi.stubGlobal("fetch", async () => replies.shift())
  expect(await request("/api/v1/algo", "Error")).toEqual({ id: "1" })
  expect(await request("/api/v1/algo", "Error", "DELETE")).toBeNull()
  expect(await request("/api/v1/algo", "Error", "POST", {})).toBeNull()
})
