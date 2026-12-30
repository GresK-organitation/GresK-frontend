import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"
import { ApiError } from "@/lib/api/client"
import { getShowDocuments } from "@/lib/api/email"
import { createExpense } from "@/lib/api/expense"
import { ExpenseForm } from "./expense-form"

vi.mock("@/lib/api/email")
vi.mock("@/lib/api/expense")

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(getShowDocuments).mockResolvedValue([])
})

test("una factura repetida avisa y solo se guarda si se confirma", async () => {
  const register = {} as never
  vi.mocked(createExpense)
    .mockRejectedValueOnce(new ApiError(409, "Ya tienes apuntada la factura A-1 de Sala.", { code: "DUPLICATE_EXPENSE_INVOICE" }))
    .mockResolvedValueOnce({ id: "g1", register })
  const onSaved = vi.fn()
  render(<ExpenseForm showId="s" expense={null} closed={false} onSaved={onSaved} />)
  fireEvent.change(screen.getByLabelText("A quién se paga"), { target: { value: "Sala" } })
  fireEvent.change(screen.getByLabelText("Nº de factura"), { target: { value: "A-1" } })
  fireEvent.click(screen.getByRole("button", { name: "Guardar gasto" }))
  expect(await screen.findByRole("alert")).toHaveTextContent("Ya tienes apuntada")
  expect(onSaved).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole("button", { name: /guardar igualmente/ }))
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(register, "g1"))
  expect(vi.mocked(createExpense).mock.calls.map(([, draft]) => draft.confirmDuplicate)).toEqual([false, true])
})

test("si se cambia el número, vuelve a comprobarlo", async () => {
  vi.mocked(createExpense).mockRejectedValue(new ApiError(409, "Repetida", { code: "DUPLICATE_EXPENSE_INVOICE" }))
  render(<ExpenseForm showId="s" expense={null} closed={false} onSaved={vi.fn()} />)
  fireEvent.change(screen.getByLabelText("A quién se paga"), { target: { value: "Sala" } })
  fireEvent.click(screen.getByRole("button", { name: "Guardar gasto" }))
  await screen.findByRole("button", { name: /guardar igualmente/ })
  fireEvent.change(screen.getByLabelText("Nº de factura"), { target: { value: "A-2" } })
  expect(screen.getByRole("button", { name: "Guardar gasto" })).toBeEnabled()
})
