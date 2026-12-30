import { describe, expect, test } from "vitest"
import type { Expense, ExpenseRegister } from "@/lib/api/types/expense"
import { amountText, categoryLabel, draftOf, eur, expenseAlerts, expenseStatus, formatIban, isPayable, parseAmount, percent } from "./expenses"

const expense = (extra: Partial<Expense> = {}): Expense => ({
  id: "g", showId: "s", fromContract: false, category: "VENUE_RENTAL", beneficiary: "Sala", concept: null, budget: 100, budgetPercentage: null,
  actual: 100, vatRate: 21, vatAmount: 21, withholdingRate: null, withholdingAmount: 0, total: 121, paid: 0, pending: 121,
  nextPayment: { amount: 121, label: "Pago", installmentId: null }, dueDate: "2027-01-10", overdue: false, status: "APPROVED", note: null,
  invoiceNumber: null, iban: "ES00", documentName: null, paidDate: null, paymentMethod: null, contract: null, ...extra,
})
const alerts = (...expenses: Expense[]) => expenseAlerts({ expenses } as ExpenseRegister)

test("importes escritos a la española y a la inglesa", () => {
  expect(["1.234,56", "1234.56", "1.234", "12 €", "21 %"].map(parseAmount)).toEqual([1234.56, 1234.56, 1234, 12, 21])
  expect(parseAmount("  ")).toBeNull()
  expect([parseAmount("abc"), parseAmount("-5"), parseAmount("1,2,3")]).toEqual([NaN, NaN, NaN])
  expect([amountText(12.5), amountText(null)]).toEqual(["12,5", ""])
})

test("textos de importes, porcentajes e IBAN", () => {
  expect(eur(1234.5).replace(/\s/g, " ")).toBe("1.234,50 €")
  expect(percent(7.125)).toBe("7,13 %")
  expect(formatIban("ES9121000418450200051332")).toBe("ES91 2100 0418 4502 0005 1332")
})

test("el caché se llama así aunque su categoría sea la de artista", () => {
  expect([categoryLabel("ARTIST_FEE"), categoryLabel("INSURANCE")]).toEqual(["Caché", "Seguro"])
})

test("a un artista sin contrato firmado no le falta la factura, le falta firmar", () => {
  expect(expenseStatus(expense({ status: "MISSING" })).label).toBe("Falta factura")
  expect(expenseStatus(expense({ status: "MISSING", fromContract: true })).label).toBe("Falta firmar")
})

test("solo se paga lo aprobado que tiene un pago pendiente", () => {
  expect(isPayable(expense())).toBe(true)
  expect(isPayable(expense({ status: "REVIEW" }))).toBe(false)
  expect(isPayable(expense({ nextPayment: null }))).toBe(false)
})

test("un gasto previsto como porcentaje no se convierte en importe al editarlo", () => {
  expect(draftOf(expense({ budgetPercentage: 10 }))).toMatchObject({ budgetAmount: null, budgetPercentage: 10 })
  expect(draftOf(expense())).toMatchObject({ budgetAmount: 100, actualAmount: 100 })
})

describe("avisos", () => {
  test("de más a menos urgente, uno por gasto", () => {
    const found = alerts(
      expense({ id: "iban", beneficiary: "Luces", iban: null }),
      expense({ id: "falta", beneficiary: "Seguro", status: "MISSING" }),
      expense({ id: "revisar", beneficiary: "Barra", status: "REVIEW", overdue: true }),
      expense({ id: "vencido", overdue: true, iban: null }),
      expense({ id: "bien" }),
    )
    expect(found.map((a) => [a.expenseId, a.text])).toEqual([
      ["vencido", "El pago a Sala venció el 10 ene"],
      ["revisar", "Revisa la factura de Barra (venció el 10 ene)"],
      ["falta", "Falta la factura de Seguro"],
      ["iban", "Falta el IBAN de Luces"],
    ])
  })

  test("los contratos se nombran como contratos", () => {
    const artist = { fromContract: true, beneficiary: "Aurora" }
    expect(alerts(expense({ ...artist, status: "REVIEW" }), expense({ ...artist, status: "MISSING" })).map((a) => a.text)).toEqual([
      "Falta aprobar la liquidación de Aurora", "Falta firmar el contrato de Aurora",
    ])
  })

  test("a partir de cuatro iguales se agrupan", () => {
    expect(alerts(...Array.from({ length: 4 }, () => expense({ status: "MISSING" })))).toEqual([{ text: "4 gastos sin factura", filter: "resolver" }])
  })
})
