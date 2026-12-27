// @vitest-environment node
import { appendFile } from "fs/promises"
import { beforeEach, expect, test, vi } from "vitest"
import { POST } from "./route"

vi.mock("fs/promises", () => {
  const fs = { appendFile: vi.fn(), mkdir: vi.fn() }
  return { ...fs, default: fs }
})

const WEBHOOK = "https://hoja.test/exec"
const sheet = vi.fn<typeof fetch>()
let ip = 0

function send(body: unknown, forwardedFor = `10.0.0.${++ip}`) {
  return POST(new Request("http://localhost/api/landing-survey", {
    method: "POST",
    headers: { "x-forwarded-for": forwardedFor },
    body: typeof body === "string" ? body : JSON.stringify(body),
  }))
}
const sentRow = () => JSON.parse(sheet.mock.calls[0][1]!.body as string)

beforeEach(() => {
  vi.mocked(appendFile).mockClear()
  sheet.mockReset().mockImplementation(async () => Response.json({ ok: true }))
  vi.stubGlobal("fetch", sheet)
  vi.stubEnv("LANDING_SURVEY_WEBHOOK_URL", WEBHOOK)
  vi.stubEnv("LANDING_SURVEY_WEBHOOK_SECRET", "clave")
  vi.spyOn(console, "error").mockImplementation(() => {})
})

test("guarda la respuesta y la manda a la hoja con el secreto, recortando lo que sobra", async () => {
  const res = await send({
    shows: " 1–10 ", tools: ["Papel", 7], features: ["a", "b", "c", "d"], pain: "x".repeat(3000),
    email: "ana@promotora.test", privacyAccepted: true, ref: "sala",
  })
  expect(res.status).toBe(200)
  expect(sheet.mock.calls[0][0]).toBe(WEBHOOK)
  expect(sentRow()).toMatchObject({
    audience: "promotora", lang: "es", shows: "1–10", tools: ["Papel"], features: ["a", "b", "c"], email: "ana@promotora.test", privacyAccepted: true, ref: "sala", secret: "clave",
  })
  expect(sentRow().pain).toHaveLength(2000)
  const line = vi.mocked(appendFile).mock.calls[0][1] as string
  expect(JSON.parse(line)).toMatchObject({ shows: "1–10" })
  expect(line).not.toContain("clave")
})

test("la del público va con sus propias preguntas y sin las de promotora", async () => {
  const res = await send({
    audience: "publico", concerts: "4–10", discovery: ["Amigos", null], features: ["a", "b", "c", "d"], unused: ["e"], wouldUse: "Sí", missing: " Más jazz ",
    shows: "1–10", lang: "ca",
  })
  expect(res.status).toBe(200)
  expect(sentRow()).toMatchObject({
    audience: "publico", lang: "ca", concerts: "4–10", discovery: ["Amigos"], features: ["a", "b", "c"], unused: ["e"], wouldUse: "Sí", missing: "Más jazz",
  })
  expect(sentRow()).not.toHaveProperty("shows")
})

test("en producción, sin la hoja configurada, avisa en vez de perder la respuesta", async () => {
  vi.stubEnv("LANDING_SURVEY_WEBHOOK_URL", "")
  vi.stubEnv("NODE_ENV", "production")
  const res = await send({ pilot: "Sí" })
  expect(res.status).toBe(503)
  expect((await res.json()).error).toContain("no podemos recoger respuestas")
  expect(appendFile).not.toHaveBeenCalled()
})

test("en local, sin la hoja, basta con el disco", async () => {
  vi.stubEnv("LANDING_SURVEY_WEBHOOK_URL", "")
  expect((await send({ pilot: "Sí" })).status).toBe(200)
  expect(appendFile).toHaveBeenCalledOnce()
  expect(sheet).not.toHaveBeenCalled()
})

test("si la hoja falla o rechaza el secreto, se sabe", async () => {
  sheet.mockImplementationOnce(async () => Response.json({ ok: false }))
  expect((await send({ pilot: "Sí" })).status).toBe(502)
  sheet.mockImplementationOnce(async () => new Response(null, { status: 500 }))
  expect((await send({ pilot: "Sí" })).status).toBe(502)
})

test.each([
  ["un cuerpo que no es JSON", "nada"],
  ["una respuesta vacía", { pain: "  ", tools: [] }],
  ["una respuesta vacía del público", { audience: "publico", shows: "1–10" }],
  ["un correo sin aceptar la privacidad", { pilot: "Sí", email: "ana@promotora.test" }],
])("rechaza %s", async (_, body) => {
  expect((await send(body)).status).toBe(400)
  expect(appendFile).not.toHaveBeenCalled()
})

test("a quien rellena el campo trampa se le dice que sí, pero no se guarda", async () => {
  expect((await send({ pilot: "Sí", website: "https://spam.test" })).status).toBe(200)
  expect(appendFile).not.toHaveBeenCalled()
  expect(sheet).not.toHaveBeenCalled()
})

test("cinco envíos por conexión cada diez minutos; inventarse la primera IP no lo evita", async () => {
  vi.useFakeTimers({ toFake: ["Date"] })
  for (let i = 0; i < 5; i++) expect((await send({ pilot: "Sí" }, `1.1.1.${i}, 9.9.9.9`)).status).toBe(200)
  expect((await send({ pilot: "Sí" }, "2.2.2.2, 9.9.9.9")).status).toBe(429)
  expect((await send({ pilot: "Sí" }, "9.9.9.8")).status).toBe(200)
  vi.advanceTimersByTime(10 * 60_000 + 1)
  expect((await send({ pilot: "Sí" }, "9.9.9.9")).status).toBe(200)
  vi.useRealTimers()
})
