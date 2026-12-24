import { describe, expect, test } from "vitest"
import type { ContractResponse } from "@/lib/api/types/contract"
import type { PromoterEvent } from "@/lib/api/types/promoter"
import type { ShowResponse } from "@/lib/api/types/show"
import { buildShowHealth, type HealthContext } from "./show-health"

const NOW = Date.parse("2027-03-01T12:00:00Z")
const inDays = (n: number) => new Date(NOW + n * 86_400_000).toISOString()

const show = (extra: Partial<ShowResponse> = {}) =>
  ({ linkedMarketplaceEventId: "e", venueBooking: { venueName: "Sala Apolo" }, status: "EN_VENTA", scheduledDate: inDays(30), ...extra }) as ShowResponse
const contract = (status: string) => ({ linkedEventId: "e", status }) as ContractResponse
const installment = (status: string, dueDate: string) => ({ linkedEventId: "e", status, dueDate }) as HealthContext["installments"][number]

const health = (s: ShowResponse, ctx: Partial<HealthContext> = {}) =>
  Object.fromEntries(
    buildShowHealth(s, { event: null, contracts: [], installments: [], pendingRiders: [], todayStr: "2027-03-01", now: NOW, ...ctx })
      .map((i) => [i.key, `${i.state}: ${i.detail}`]),
  )

test("a un show recién creado le falta todo, y no se habla de lo que aún no aplica", () => {
  expect(health(show({ linkedMarketplaceEventId: null, venueBooking: null }))).toEqual({
    sala: "bad: Sin recinto asignado", ficha: "bad: Sin ficha de venta", contrato: "bad: Sin contrato vinculado",
  })
})

test.each([
  [["DRAFT", "SIGNED"], "ok: Firmado"],
  [["DRAFT", "DELIVERED"], "warn: Pendiente de firma"],
  [["DRAFT"], "warn: En borrador"],
])("contratos %j", (statuses, expected) => {
  expect(health(show(), { contracts: statuses.map(contract) }).contrato).toBe(expected)
})

test.each([
  [[installment("PENDING", "2027-02-28"), installment("PENDING", "2027-02-01")], "bad: 2 vencidos"],
  [[installment("PENDING", "2027-03-01")], "warn: 1 pendiente"],
  [[installment("PAID", "2027-02-01")], "ok: Todo pagado"],
  [[installment("CANCELLED", "2027-02-01")], undefined],
])("pagos %#", (installments, expected) => {
  expect(health(show(), { installments }).pagos).toBe(expected)
})

test("un rider sin confirmar es grave la última semana", () => {
  const pendingRiders = [{ eventId: "e", unconfirmedRequiredCount: 2, totalRequiredCount: 9 }] as HealthContext["pendingRiders"]
  expect(health(show(), { pendingRiders }).rider).toBe("warn: 2 de 9 sin confirmar")
  expect(health(show({ scheduledDate: inDays(5) }), { pendingRiders }).rider).toBe("bad: 2 de 9 sin confirmar")
  expect(health(show()).rider).toBe("ok: Sin pendientes")
})

describe("ventas", () => {
  const sold = (ticketsSold: number, totalCapacity = 100) => ({ event: { ticketsSold, totalCapacity } as PromoterEvent })

  test("pocas entradas solo son graves si queda poco", () => {
    expect(health(show(), sold(20)).ventas).toBe("warn: 20% vendido")
    expect(health(show({ scheduledDate: inDays(10) }), sold(20)).ventas).toBe("bad: 20% vendido")
    expect(health(show({ scheduledDate: inDays(10) }), sold(60)).ventas).toBe("ok: 60% vendido")
  })

  test("sin aforo o fuera de venta no se valoran", () => {
    expect(health(show(), sold(0, 0)).ventas).toBeUndefined()
    expect(health(show({ status: "CONFIRMADO" }), sold(20)).ventas).toBeUndefined()
  })
})
