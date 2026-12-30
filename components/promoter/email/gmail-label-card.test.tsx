import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"
import { chooseGmailLabel, getGmailLabels, syncGmailNow } from "@/lib/api/email"
import type { GmailStatus } from "@/lib/api/types/email"
import { GmailLabelCard } from "./gmail-label-card"

vi.mock("@/lib/api/email")

const LABELS = [
  { id: "Label_7", name: "Conciertos" },
  { id: "Label_8", name: "Salas" },
]

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(getGmailLabels).mockResolvedValue(LABELS)
})

test("sin etiqueta avisa de que no se lee nada, y al elegirla trae los correos que ya la llevan", async () => {
  const saved = { connected: true, label: LABELS[0] } as GmailStatus
  vi.mocked(chooseGmailLabel).mockResolvedValue(saved)
  vi.mocked(syncGmailNow).mockResolvedValue(3)
  const onChange = vi.fn()
  render(<GmailLabelCard label={null} onChange={onChange} />)
  expect(screen.getByText(/Ninguno hasta que elijas/)).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled()

  await screen.findByRole("option", { name: "Conciertos" })
  fireEvent.change(screen.getByLabelText("Etiqueta de Gmail"), { target: { value: "Label_7" } })
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }))

  await vi.waitFor(() => expect(syncGmailNow).toHaveBeenCalled())
  expect(chooseGmailLabel).toHaveBeenCalledWith("Label_7")
  expect(onChange).toHaveBeenCalledWith(saved)
})

test("si la etiqueta se ha borrado en Gmail, lo dice", async () => {
  render(<GmailLabelCard label={{ id: "Label_1", name: "Antigua" }} onChange={vi.fn()} />)
  expect(await screen.findByText(/«Antigua» ya no está en tu Gmail/)).toBeInTheDocument()
})

test("quien no tiene etiquetas puede crear una y volver a mirar", async () => {
  vi.mocked(getGmailLabels).mockResolvedValueOnce([])
  render(<GmailLabelCard label={null} onChange={vi.fn()} />)
  fireEvent.click(await screen.findByRole("button", { name: "Ya la he creado" }))
  expect(await screen.findByRole("option", { name: "Salas" })).toBeInTheDocument()
})
