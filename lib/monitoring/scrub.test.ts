import type { ErrorEvent } from "@sentry/nextjs"
import { describe, expect, it } from "vitest"
import { maskPath, maskText, scrub } from "./scrub"

describe("maskPath", () => {
  it("quita ids, llaves y parámetros, y deja la ruta reconocible", () => {
    expect(maskPath("/promoter/contracts/7f3a1c02-aaaa-bbbb-cccc-1234567890ab?email=ana@sala.es")).toBe("/promoter/contracts/:id")
    expect(maskPath("/epk/abcdefghijklmnopqrstuvwxyzABCD#fotos")).toBe("/epk/:id")
    expect(maskPath("/my-tickets")).toBe("/my-tickets")
  })
})

describe("maskText", () => {
  it("tapa correos, tokens y las direcciones con llave", () => {
    const masked = maskText("Bearer abcdef123456 de ana.puig@sala.es en https://gresk.test/epk/k3yk3yk3y?x=1 con eyJhbGci.eyJzdWIi.firma")
    expect(masked).toBe("Bearer *** de a***@sala.es en https://gresk.test/epk/:id con ***")
  })
})

describe("scrub", () => {
  it("solo deja pasar qué ha fallado, dónde y en qué versión", () => {
    const event = {
      type: undefined,
      event_id: "e1",
      release: "gresk-frontend@1",
      tags: { page: "/feed" },
      user: { email: "ana@sala.es", ip_address: "10.0.0.1" },
      request: { url: "https://gresk.test/feed?token=x", cookies: { gresk: "x" }, headers: { Authorization: "x" } },
      server_name: "maquina",
      extra: { nota: "privada" },
      contexts: { device: { nota: "privada" } },
      breadcrumbs: [{ message: "clic en Ana" }],
      exception: {
        values: [{
          type: "Error",
          value: "Falla ana@sala.es",
          stacktrace: { frames: [
            { filename: "https://gresk.test/_next/static/chunks/0a1b2c.js?v=2", lineno: 3, vars: { nota: "privada" } },
            { filename: "https://gresk.test/epk/k3yk3yk3y", lineno: 1 },
          ] },
        }],
      },
    } satisfies ErrorEvent

    const sent = scrub(event)

    expect(sent.exception?.values?.[0].value).toBe("Falla a***@sala.es")
    expect(sent.exception?.values?.[0].stacktrace?.frames?.map((f) => f.filename)).toEqual([
      "https://gresk.test/_next/static/chunks/0a1b2c.js",
      "https://gresk.test/epk/:id",
    ])
    expect(sent.tags).toEqual({ page: "/feed" })
    const json = JSON.stringify(sent)
    for (const secret of ["ana@", "10.0.0.1", "privada", "cookies", "Authorization", "maquina", "clic", "k3y"]) {
      expect(json).not.toContain(secret)
    }
  })
})
