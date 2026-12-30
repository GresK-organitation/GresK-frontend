import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"
import { ApiError } from "@/lib/api/client"
import { getContracts } from "@/lib/api/contract"
import { calculateSettlement, correctSettlement, createSettlementAgreement, voidSettlementAgreement } from "@/lib/api/finance"
import type { SettlementResponse } from "@/lib/api/types/finance"
import { SettlementModal } from "./settlement-modal"

vi.mock("@/lib/api/contract")
vi.mock("@/lib/api/finance")

const mocked = <T extends (...args: never[]) => unknown>(fn: T) => vi.mocked(fn) as unknown as ReturnType<typeof vi.fn>
const type = (label: RegExp | string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

beforeEach(() => {
  vi.resetAllMocks()
  mocked(getContracts).mockResolvedValue([{ id: "c1", referenceNumber: "GRK-1", partyBName: "Aurora" }])
  mocked(createSettlementAgreement).mockResolvedValue({ id: "a1" })
  mocked(voidSettlementAgreement).mockResolvedValue(undefined)
})

test("si nadie ha apuntado la comisión de venta, la pide y no la da por cero", async () => {
  mocked(calculateSettlement)
    .mockRejectedValueOnce(new ApiError(422, "Falta la comisión de venta de entradas.", { code: "TICKETING_COMMISSION_MISSING" }))
    .mockResolvedValueOnce({ id: "l1" })
  const onSaved = vi.fn()
  render(<SettlementModal onClose={vi.fn()} onSaved={onSaved} />)
  await screen.findByRole("option", { name: /GRK-1/ })
  type("Contrato firmado", "c1")
  type("Tipo de acuerdo", "DOOR_SPLIT")
  type("% del artista", "70")
  expect(screen.queryByLabelText(/Comisión de venta/)).toBeNull()

  fireEvent.click(screen.getByRole("button", { name: "Crear y calcular" }))
  expect(await screen.findByRole("alert")).toHaveTextContent("Falta la comisión")
  type(/Comisión de venta/, "120,50")
  fireEvent.click(screen.getByRole("button", { name: "Crear y calcular" }))
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith({ id: "l1" }))
  expect(mocked(calculateSettlement).mock.calls).toEqual([["a1", undefined], ["a1", 120.5]])
  expect(createSettlementAgreement).toHaveBeenCalledWith(
    expect.objectContaining({ linkedContractId: "c1", artistPercentage: 70, guaranteedAmount: undefined, percentageBase: "NET_BOX_OFFICE" }))
})

test("corregir parte de los datos que había y no deja cambiar el contrato", async () => {
  const wrong = {
    id: "l1", linkedContractId: "c1", dealType: "VERSUS", guaranteedAmount: 5000, artistPercentage: 70, revenueThreshold: null,
    percentageBase: "NET_BOX_OFFICE", ticketingCommissionDeducted: 0,
  } as SettlementResponse
  mocked(correctSettlement).mockResolvedValue({ id: "l2" })
  const onSaved = vi.fn()
  render(<SettlementModal correcting={wrong} onClose={vi.fn()} onSaved={onSaved} />)
  expect(getContracts).not.toHaveBeenCalled()
  expect(screen.queryByLabelText("Contrato firmado")).toBeNull()
  expect(screen.getByLabelText(/Comisión de venta/)).toHaveValue("0")

  type(/Importe garantizado/, "mil")
  fireEvent.click(screen.getByRole("button", { name: /Corregir/ }))
  expect(await screen.findByRole("alert")).toHaveTextContent("solo números")
  type(/Importe garantizado/, "500")
  type(/Sobre qué va el porcentaje/, "BOX_OFFICE_WITHOUT_VAT")
  fireEvent.click(screen.getByRole("button", { name: /Corregir/ }))
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith({ id: "l2" }))
  expect(correctSettlement).toHaveBeenCalledWith("l1", {
    dealType: "VERSUS", guaranteedAmount: 500, artistPercentage: 70, revenueThreshold: undefined,
    percentageBase: "BOX_OFFICE_WITHOUT_VAT", ticketingCommission: undefined,
  })
})
