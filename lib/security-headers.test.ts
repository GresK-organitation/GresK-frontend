import { expect, test } from "vitest"
import { contentSecurityPolicy, securityHeaders } from "./security-headers"

const ENV = {
  NEXT_PUBLIC_API_URL: "https://api.gresk.test/base",
  NEXT_PUBLIC_SENTRY_DSN: "https://clave@sentry.test/1",
}
const directive = (csp: string, name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `))

test("solo se habla con el backend y los servicios configurados", () => {
  const connect = directive(contentSecurityPolicy(ENV, false), "connect-src")
  expect(connect).toContain("https://api.gresk.test ")
  expect(connect).toContain("https://sentry.test")
  expect(connect).not.toContain("clave")
  expect(connect).not.toContain("ws:")
})

test("sin configurar, la política sigue siendo válida", () => {
  expect(contentSecurityPolicy({ NEXT_PUBLIC_API_URL: "no es una url" }, false)).not.toMatch(/undefined|no es una url/)
})

test("eval solo se permite en desarrollo", () => {
  expect(directive(contentSecurityPolicy(ENV, false), "script-src")).not.toContain("unsafe-eval")
  expect(directive(contentSecurityPolicy(ENV, true), "script-src")).toContain("unsafe-eval")
})

test("nadie puede incrustar la web y la puerta conserva cámara y ubicación", () => {
  const headers = Object.fromEntries(securityHeaders(ENV, false).map((h) => [h.key, h.value]))
  expect(directive(headers["Content-Security-Policy"], "frame-ancestors")).toBe("frame-ancestors 'none'")
  expect(headers["X-Frame-Options"]).toBe("DENY")
  expect(headers["Permissions-Policy"]).toContain("camera=(self), geolocation=(self)")
})
