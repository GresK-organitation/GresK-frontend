import { beforeEach, expect, test, vi } from "vitest"
import { ApiError } from "@/lib/api/client"
import { calculateSettlement, createSettlementAgreement, voidSettlementAgreement } from "@/lib/api/finance"
import { createSettlement, isCommissionMissing, usesCommission } from "./settlements"

vi.mock("@/lib/api/finance")

const mocked = <T extends (...args: never[]) => unknown>(fn: T) => vi.mocked(fn) as unknown as ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.clearAllMocks()
  mocked(createSettlementAgreement).mockResolvedValue({ id: "a" })
  mocked(voidSettlementAgreement).mockResolvedValue(undefined)
})

test("crea el acuerdo y calcula con la comisión indicada", async () => {
  mocked(calculateSettlement).mockResolvedValue({ id: "l" })
  expect(await createSettlement("c", { dealType: "DOOR_SPLIT", artistPercentage: 70 }, 0)).toEqual({ id: "l" })
  expect(createSettlementAgreement).toHaveBeenCalledWith({ linkedContractId: "c", dealType: "DOOR_SPLIT", artistPercentage: 70 })
  expect(calculateSettlement).toHaveBeenCalledWith("a", 0)
  expect(voidSettlementAgreement).not.toHaveBeenCalled()
})

test("si no se puede calcular deshace el acuerdo y dice por qué, aunque deshacerlo falle", async () => {
  const missing = new ApiError(422, "Falta la comisión", { code: "TICKETING_COMMISSION_MISSING" })
  mocked(calculateSettlement).mockRejectedValue(missing)
  mocked(voidSettlementAgreement).mockRejectedValue(new Error("503"))
  await expect(createSettlement("c", { dealType: "VERSUS" })).rejects.toBe(missing)
  expect(voidSettlementAgreement).toHaveBeenCalledWith("a")
  expect(isCommissionMissing(missing)).toBe(true)
  expect(isCommissionMissing(new Error("503"))).toBe(false)
})

test("la comisión solo cuenta si el artista cobra un porcentaje de la taquilla neta", () => {
  expect(usesCommission({ dealType: "VERSUS", percentageBase: "NET_BOX_OFFICE" })).toBe(true)
  expect(usesCommission({ dealType: "VERSUS", percentageBase: "GROSS_BOX_OFFICE" })).toBe(false)
  expect(usesCommission({ dealType: "FLAT_FEE", percentageBase: "NET_BOX_OFFICE" })).toBe(false)
})
