import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, test, vi } from "vitest"
import NewContractPage from "./page"

const push = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), useSearchParams: () => new URLSearchParams() }))

const company = { name: "Promotora SL", taxId: "B00000000", address: null, signatoryName: null, signatoryRole: null, email: null, country: "ES", taxResident: true }
const blueprint = { id: "b1", name: "Actuación", type: "PERFORMANCE", system: true, clauses: [{ title: "Objeto", content: "Actuación en directo." }], paymentTerms: [], jurisdiction: "Barcelona", layout: null }
const page = (content: unknown[]) => Response.json({ content, total: content.length, size: 100 })

let sent: { method: string; path: string; body: Record<string, unknown> }[]
let failUpdate: boolean

beforeEach(() => {
  sessionStorage.clear()
  push.mockReset()
  sent = []
  failUpdate = false
  window.scrollTo = vi.fn()
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const path = new URL(url).pathname
    const method = init?.method ?? "GET"
    if (method !== "GET") {
      sent.push({ method, path, body: JSON.parse(init!.body as string) })
      if (method === "PUT" && failUpdate) return Response.json({ status: 422, detail: "Revisa el caché.", code: "X" }, { status: 422 })
      return Response.json({ id: "c1" })
    }
    if (path.endsWith("/artists") || path.includes("/artists/")) return page([{ id: "a1", name: "Artista Uno", genres: [], status: "CONFIRMED", contact: "a@artista.test", feeMin: 900 }])
    if (path.includes("blueprint") || path.includes("template")) return page([blueprint])
    if (path.includes("company")) return Response.json(company)
    if (path.includes("branding")) return Response.json({ logoId: null, accentColor: "#000000", footerText: null })
    if (path.includes("counterpart")) return page([])
    return page([])
  })
})

const next = () => userEvent.click(screen.getByRole("button", { name: "Siguiente →" }))

async function writeContract() {
  render(<NewContractPage />)
  await screen.findByText("Promotora SL")
  await userEvent.selectOptions(await screen.findByLabelText("Artista (opcional)"), await screen.findByRole("option", { name: "Artista Uno" }))
  await next()
  await userEvent.type(screen.getByLabelText("Recinto"), "Sala Uno")
  await userEvent.type(screen.getByLabelText("Fecha"), "2030-05-10")
  await userEvent.click(screen.getByRole("button", { name: "50 % + 50 %" }))
  await next()
}

test("de elegir artista a crear el borrador, con su contraparte, la plantilla y los pagos", async () => {
  await writeContract()
  expect(screen.queryByText(/Antes de enviarlo faltará/)).toBeNull() // el caché sale de la ficha del artista
  await userEvent.click(screen.getByRole("button", { name: "Crear borrador" }))
  await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/promoter/contracts/c1"))

  const [create, update] = sent
  expect(create).toMatchObject({ method: "POST", body: { type: "PERFORMANCE", partyAName: "Promotora SL" } })
  expect(update).toMatchObject({
    method: "PUT",
    body: {
      partyB: { name: "Artista Uno", email: "a@artista.test" }, linkedArtistId: "a1", perfVenue: "Sala Uno", perfEventDate: "2030-05-10",
      jurisdiction: "Barcelona", clauses: [{ order: 1, title: "Objeto" }], paymentTerms: [{ percentage: 50 }, { percentage: 50 }],
    },
  })
  expect(sessionStorage.length).toBe(0)
})

test("si falla al guardar, reintentar no crea un segundo contrato", async () => {
  await writeContract()
  failUpdate = true
  await userEvent.click(screen.getByRole("button", { name: "Crear borrador" }))
  await vi.waitFor(() => expect(sent.filter((s) => s.method === "PUT")).toHaveLength(1))
  expect(push).not.toHaveBeenCalled()

  failUpdate = false
  await userEvent.click(await screen.findByRole("button", { name: "Crear borrador" }))
  await vi.waitFor(() => expect(push).toHaveBeenCalled())
  expect(sent.filter((s) => s.method === "POST")).toHaveLength(1)
})

test("lo escrito sobrevive a recargar la página", async () => {
  const { unmount } = render(<NewContractPage />)
  await screen.findByText("Promotora SL")
  await userEvent.type(screen.getAllByLabelText("Nombre o razón social")[0], "Banda Dos")
  unmount()
  render(<NewContractPage />)
  expect((await screen.findAllByLabelText("Nombre o razón social"))[0]).toHaveValue("Banda Dos")
})
