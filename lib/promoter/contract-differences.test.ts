import assert from "node:assert/strict"
import { test } from "node:test"
import type { ContractVersion } from "../api/contract-versions.ts"
import { emptyForm, EMPTY_PARTY, toPayload, type ContractForm } from "../../components/promoter/contract/form.ts"
import { contractDifferences } from "./contract-differences.ts"

const version: ContractVersion = {
  id: "v", versionNumber: 2, status: "CURRENT", partyA: null, partyB: { ...EMPTY_PARTY, name: "Agencia Sur" },
  performanceDetails: { venue: "Sala Apolo", eventDate: "2027-05-01", durationMinutes: 90, showTime: null },
  feeAmount: 1500, feeCurrency: "EUR", paymentTerms: [{ percentage: 100, description: "Al acabar", method: "Transferencia", paid: false }],
  withholdingTax: null, clauses: [{ order: 1, title: "Objeto", content: "a" }, { order: 2, title: "Pago", content: "b" }],
  jurisdiction: "Madrid", contractCity: null, contractDate: null, changeSummary: null, createdBy: "p", createdAt: "2026-12-24T00:00:00Z",
}

const same = (): ContractForm => ({
  ...emptyForm(), partyB: { ...EMPTY_PARTY, name: "Agencia Sur" }, venue: "Sala Apolo", eventDate: "2027-05-01", duration: "90",
  feeAmount: "1500", paymentTerms: version.paymentTerms, clauses: version.clauses, jurisdiction: "Madrid",
})

test("un contrato que no ha cambiado no tiene diferencias", () => {
  assert.deepEqual(contractDifferences(version, same(), "PERFORMANCE"), [])
})

test("dice qué dato y qué cláusula han cambiado", () => {
  const now = { ...same(), feeAmount: "1800", jurisdiction: "", withholdingType: "IRPF_DOMESTIC" as const, clauses: [{ order: 1, title: "Objeto", content: "otro" }, { order: 2, title: "", content: "c" }] }
  const found = contractDifferences(version, now, "PERFORMANCE").map((d) => d.replaceAll("\u00a0", " "))
  assert.deepEqual(found, [
    "Caché: 1.500,00 € → 1.800,00 €", "Retención: Sin retención → IRPF (nacional)", "Jurisdicción: Madrid → vacío",
    "Cláusula modificada: Objeto", "Cláusula añadida: sin título", "Cláusula quitada: Pago",
  ])
})

test("de una versión antigua, sin jurisdicción ni firma, no se inventan cambios", () => {
  assert.deepEqual(contractDifferences({ ...version, jurisdiction: null }, same(), "PERFORMANCE"), [])
})

test("un país a medio escribir no se envía", () => {
  const form = { ...same(), partyA: { ...EMPTY_PARTY, country: "E" }, partyB: { ...EMPTY_PARTY, country: "FR" } }
  const payload = toPayload(form, "PERFORMANCE")
  assert.equal(payload.partyA?.country, null)
  assert.equal(payload.partyB?.country, "FR")
})
