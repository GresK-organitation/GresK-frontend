import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, test, vi } from "vitest"
import type { EventResponse } from "@/lib/api/types/event"
import { EventBefore } from "./event-before"

const push = vi.fn()
const session = { isLoggedIn: true, role: "user" as string | null }
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/events/e1", useSearchParams: () => new URLSearchParams() }))
vi.mock("@/lib/auth-context", () => ({ useAuth: () => session }))

const event = (patch: Partial<EventResponse> = {}) => ({
  id: "e1", title: "Noche de prueba", status: "PUBLISHED", genres: [], artists: [], description: null,
  amount: 18, discountedAmount: null, currency: "EUR", totalCapacity: 200, availableCapacity: 50,
  eventDate: new Date(Date.now() + 10 * 86_400_000).toISOString(), place: "Sala", city: "Barcelona", street: null,
  latitude: null, longitude: null, coverImageUrl: null, flashDealEndsAt: null, ...patch,
}) as EventResponse

const purchases: unknown[] = []
let answer: () => Response
let access: object
let redeemed: boolean
const buy = () => screen.getByRole("button", { name: /Comprar entrada/ })

beforeEach(() => {
  Object.assign(session, { isLoggedIn: true, role: "user" })
  push.mockReset()
  purchases.length = 0
  access = { enabled: false, minLevel: null, quota: 0, remaining: 0, redeemed: false }
  redeemed = false
  answer = () => Response.json({ id: "t1", eventId: "e1", paymentMode: "SIMULATED" })
  Element.prototype.scrollIntoView = vi.fn()
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} })
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (url.endsWith("/early-access")) return Response.json(access)
    if (url.endsWith("/early-access/redeem")) {
      redeemed = true
      return new Response(null, { status: 204 })
    }
    if (!url.endsWith("/api/v1/tickets")) return Response.json({}, { status: 404 })
    purchases.push(JSON.parse(init!.body as string))
    return answer()
  })
})

test("compra, atribuye la recomendación y lleva a la entrada", async () => {
  render(<EventBefore event={event()} ticketId={null} recommendationId="r1" />)
  await userEvent.click(buy())
  await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/my-tickets/t1?eventId=e1&pago=simulado"))
  expect(purchases).toEqual([{ eventId: "e1", recommendationId: "r1" }])
})

test("si se agota mientras compras, lo dice y deja volver a intentarlo", async () => {
  answer = () => Response.json({ status: 409, detail: "Ya no quedan entradas.", code: "TICKETS_SOLD_OUT" }, { status: 409 })
  render(<EventBefore event={event()} ticketId={null} />)
  await userEvent.click(buy())
  expect(await screen.findByRole("alert")).toHaveTextContent("Ya no quedan entradas.")
  expect(buy()).toBeEnabled()
  expect(push).not.toHaveBeenCalled()
})

test("en venta anticipada, comprar canjea el acceso y sigue", async () => {
  access = { enabled: true, minLevel: "GOLD", quota: 20, remaining: 3, redeemed: false }
  answer = () => redeemed
    ? Response.json({ id: "t1", eventId: "e1", paymentMode: "REAL" })
    : Response.json({ status: 403, detail: "Canjea antes tu acceso.", code: "EARLY_ACCESS_REQUIRED" }, { status: 403 })
  render(<EventBefore event={event()} ticketId={null} />)
  expect(await screen.findByText(/nivel Oro o más. Quedan 3 plazas/)).toBeVisible()
  await userEvent.click(buy())
  await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/my-tickets/t1?eventId=e1"))
  expect(purchases).toHaveLength(2)
})

test("sin sesión pide entrar en vez de comprar", async () => {
  Object.assign(session, { isLoggedIn: false, role: null })
  render(<EventBefore event={event()} ticketId={null} />)
  await userEvent.click(buy())
  expect(await screen.findByLabelText("Correo electrónico")).toBeVisible()
  expect(purchases).toEqual([])
})

test("una promotora no puede comprar", async () => {
  session.role = "promoter"
  render(<EventBefore event={event()} ticketId={null} />)
  await userEvent.click(buy())
  expect(await screen.findByRole("alert")).toHaveTextContent("Solo las cuentas de fan")
  expect(purchases).toEqual([])
})

test.each([
  ["agotado", { availableCapacity: 0 }, null, "Agotado"],
  ["cancelado", { status: "CANCELLED" }, null, "Cancelado"],
  ["ya empezado", { eventDate: new Date(Date.now() - 3_600_000).toISOString() }, null, "Ya ha empezado"],
  ["con entrada", {}, "t1", "Vas a ir"],
])("%s: explica por qué no se vende", (_, patch, ticketId, title) => {
  render(<EventBefore event={event(patch)} ticketId={ticketId} />)
  expect(screen.getByText(title)).toBeVisible()
  expect(screen.queryByRole("button", { name: /Comprar/ })).toBeNull()
})

test("enseña el precio rebajado junto al de antes", () => {
  render(<EventBefore event={event({ discountedAmount: 12.5 })} ticketId={null} />)
  expect(screen.getByText("12,50 €")).toBeVisible()
  expect(screen.getByText("18 €")).toBeVisible()
})
