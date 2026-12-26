import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, test, vi } from "vitest"
import { SHOW_DRAFT_STORAGE_KEY as DRAFT_KEY } from "@/lib/api/show"
import NewShowPage from "./page"

let query = "new=1"
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams(query) }))

const show = { id: "s1", name: "Noche de prueba", status: "BORRADOR", scheduledDate: "2099-05-10T19:00:00Z", createdAt: "2026-01-01T00:00:00Z", venueBooking: null, linkedMarketplaceEventId: null, financialSimulation: null }
const venue = { id: "v1", name: "Sala Uno", address: { city: "Barcelona" }, capacityConfigurations: [{ code: "PISTA", label: "Pista", maxCapacity: 300 }] }

let sent: { method: string; path: string; body: unknown }[]
let replies: Record<string, () => Response>

beforeEach(() => {
  query = "new=1"
  localStorage.clear()
  sent = []
  replies = {
    "GET /api/v1/venues": () => Response.json({ content: [venue], total: 1, size: 100 }),
    "GET /api/v1/promoters/me/artists/recent": () => Response.json([]),
    "POST /api/v1/shows": () => Response.json(show),
    "GET /api/v1/shows/s1": () => Response.json(show),
    "PUT /api/v1/shows/s1/venue": () => Response.json({ ...show, venueBooking: { venueId: "v1", venueName: "Sala Uno", capacityConfigCode: "PISTA", confirmedCapacity: 300 } }),
  }
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${new URL(url).pathname}`
    // La renovación de sesión puede llegar en cualquier momento y no es lo que se prueba.
    if (key === "POST /api/v1/auth/refresh") return new Response(null, { status: 401 })
    if (init?.method && init.method !== "GET") sent.push({ method: init.method, path: new URL(url).pathname, body: init.body && JSON.parse(init.body as string) })
    return replies[key]?.() ?? Response.json({ content: [], total: 0, size: 100 })
  })
})

async function fillBasics(date = "2099-05-10") {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText("Nombre del show"), " Noche de prueba ")
  await user.type(screen.getByLabelText("Fecha"), date)
  await user.type(screen.getByLabelText("Hora"), "21:00")
  return user
}

test("no deja crear un show en el pasado", async () => {
  render(<NewShowPage />)
  await fillBasics("2020-01-01")
  expect(screen.getByText(/deben ser futuras/)).toBeVisible()
  expect(screen.getByRole("button", { name: "Crear producción" })).toBeDisabled()
})

test("crear el show guarda el borrador y abre el paso del recinto", async () => {
  render(<NewShowPage />)
  expect(screen.getByRole("button", { name: /Recinto y aforo/ })).toBeDisabled()
  const user = await fillBasics()
  await user.click(screen.getByRole("button", { name: "Crear producción" }))

  expect(await screen.findByRole("heading", { level: 1, name: /Noche de prueba/ })).toBeVisible()
  // Las 21:00 de Madrid, en mayo, son las 19:00 UTC.
  expect(sent[0]).toEqual({ method: "POST", path: "/api/v1/shows", body: { name: "Noche de prueba", tentativeDate: "2099-05-10T19:00:00.000Z" } })
  expect(localStorage.getItem(DRAFT_KEY)).toBe("s1")

  await user.click(await screen.findByRole("button", { name: /Sala Uno/ }))
  await user.click(screen.getByRole("button", { name: /Pista/ }))
  const links = within(screen.getByRole("complementary"))
  expect(await links.findByText("Sala Uno · 300 pax")).toBeInTheDocument()
  expect(sent.at(-1)).toMatchObject({ path: "/api/v1/shows/s1/venue", body: { venueId: "v1", capacityConfigCode: "PISTA" } })
})

test("si el servidor lo rechaza, enseña el motivo y conserva lo escrito", async () => {
  replies["POST /api/v1/shows"] = () => Response.json({ status: 409, detail: "Ya tienes un show esa noche.", code: "X" }, { status: 409 })
  render(<NewShowPage />)
  const user = await fillBasics()
  await user.click(screen.getByRole("button", { name: "Crear producción" }))
  expect(await screen.findByText(/Ya tienes un show esa noche/)).toBeVisible()
  expect(screen.getByLabelText("Hora")).toHaveValue("21:00")
})

test("al volver recupera el borrador en curso, salvo que ya esté confirmado", async () => {
  query = ""
  localStorage.setItem(DRAFT_KEY, "s1")
  const { unmount } = render(<NewShowPage />)
  expect(await screen.findByText(/Borrador recuperado/)).toBeVisible()
  expect(screen.getByLabelText("Nombre del show")).toHaveValue("Noche de prueba")
  unmount()

  replies["GET /api/v1/shows/s1"] = () => Response.json({ ...show, status: "CONFIRMADO" })
  render(<NewShowPage />)
  expect(await screen.findByLabelText("Nombre del show")).toHaveValue("")
  expect(localStorage.getItem(DRAFT_KEY)).toBeNull()
})
