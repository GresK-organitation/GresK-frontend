import { expect, test } from "vitest"
import type { ContractResponse } from "@/lib/api/types/contract"
import { advisedToSend, emptyForm, fromContract, missingToSend, paymentTotal, suggestWithholding, toPayload, withheldAmount, type ContractForm } from "./form"

const term = (percentage: number) => ({ percentage, description: "" }) as ContractForm["paymentTerms"][number]
const form = (patch: Partial<ContractForm> = {}): ContractForm => {
  const f = emptyForm()
  return {
    ...f, partyA: { ...f.partyA, name: "Promotora" }, partyB: { ...f.partyB, name: "Artista" },
    venue: "Sala", eventDate: "2030-05-10", feeAmount: "1200",
    clauses: [{ order: 7, title: "Uno", content: "Texto" }], ...patch,
  }
}

test("un contrato completo no pide nada; uno vacío dice todo lo que falta", () => {
  expect(missingToSend(form(), "PERFORMANCE")).toEqual([])
  expect(missingToSend(emptyForm(), "PERFORMANCE")).toHaveLength(6)
  // Sin concierto no hacen falta fecha, recinto ni caché.
  expect(missingToSend(emptyForm(), "TICKETING")).toEqual(["el nombre de tu empresa", "el nombre de la contraparte", "al menos una cláusula"])
  expect(missingToSend(form({ paymentTerms: [term(50), term(40)] }), "PERFORMANCE")).toEqual(["que los pagos sumen el 100 %"])
  expect(missingToSend(form({ clauses: [{ order: 1, title: "Uno", content: " " }] }), "PERFORMANCE")).toEqual(["el texto de todas las cláusulas"])
  expect(advisedToSend(form())).toEqual(["tu NIF/CIF", "el NIF/CIF de la contraparte", "la jurisdicción"])
})

test("la suma de los pagos no arrastra decimales", () => {
  expect(paymentTotal([term(33.3), term(33.3), term(33.4)])).toBe(100)
})

test("la retención se calcula en céntimos y viaja con su base", () => {
  const f = form({ feeAmount: "1234.56", withholdingType: "IRPF_DOMESTIC", withholdingRate: "15" })
  expect(withheldAmount(f)).toBe(185.18)
  expect(toPayload(f, "PERFORMANCE").withholdingTax).toMatchObject({ type: "IRPF_DOMESTIC", ratePercentage: 15, taxBase: 1234.56, withheldAmount: 185.18 })
  expect(withheldAmount(form())).toBeNull()
  expect(toPayload(form(), "PERFORMANCE").withholdingTax).toBeNull()
})

test("lo que se envía: cláusulas numeradas, vacíos a nulo y sin actuación si el tipo no la tiene", () => {
  const f = form({ partyB: { ...form().partyB, country: "E" } })
  const payload = toPayload(f, "PERFORMANCE")
  expect(payload).toMatchObject({ perfVenue: "Sala", feeAmount: 1200, jurisdiction: null, linkedArtistId: null })
  expect(payload.clauses).toEqual([{ order: 1, title: "Uno", content: "Texto" }])
  expect(payload.partyB?.country).toBeNull() // país a medio escribir
  expect(toPayload(f, "TICKETING")).toMatchObject({ perfVenue: null, perfEventDate: null, perfDurationMinutes: null })
})

test("abrir un contrato guardado sin datos da un formulario vacío", () => {
  expect(fromContract({} as ContractResponse)).toEqual(emptyForm())
})

test.each([
  [{ country: "FR" }, "IRNR_NON_RESIDENT", "19"],
  [{ country: "US" }, "IRNR_NON_RESIDENT", "24"],
  [{ taxResident: false, country: "ES" }, "IRNR_NON_RESIDENT", null],
  [{ taxId: "x1234567l" }, "IRPF_DOMESTIC", "15"],
  [{ taxId: "B00000000" }, "NONE", ""],
])("retención sugerida para %o", (party, type, rate) => {
  const s = suggestWithholding({ ...emptyForm().partyB, ...party })
  expect(s?.type).toBe(type)
  if (rate !== null) expect(s?.rate).toBe(rate)
})

test("sin NIF ni país no se sugiere retención", () => {
  expect(suggestWithholding(emptyForm().partyB)).toBeNull()
})
