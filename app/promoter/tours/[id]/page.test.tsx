import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, test, vi } from "vitest"
import TourPage from "./page"

let query: string
vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "g1" }),
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(query),
}))

const preference = { preferredRoomType: null, preferredRoommateId: null, doNotShareWith: [] as string[] }
const person = (id: string, displayName: string) =>
  ({ id, personType: "CREW", personId: `p-${id}`, displayName, role: "OTHER", needs: [], roomingPreference: preference, active: true })
const tour = {
  id: "g1", artistId: "a1", name: "Gira de prueba", startDate: "2027-03-05", endDate: "2027-03-07", status: "PLANNED", notes: null,
  legs: [{ bookingId: "b1", sequenceOrder: 1, showDate: "2027-03-05", venueName: "Sala Uno", venueCity: "Madrid" }],
  emergencyContacts: [], pointsOfInterest: [],
}
const hotel = {
  id: "h1", tourId: "g1", hotelName: "Hotel Uno", hotelAddress: null, checkInDate: "2027-03-05", checkOutDate: "2027-03-06",
  allotments: [{ roomType: "TWIN", quantity: 1, costAmount: 80, currency: "EUR" }], assignments: [],
}

let sent: { key: string; body: unknown }[]
let replies: Record<string, () => Response>

beforeEach(() => {
  query = "tab=hoteles"
  sent = []
  replies = {
    "GET /logistics/tours/g1": () => Response.json(tour),
    "GET /logistics/travel-parties/by-tour/g1": () => Response.json({ id: "tp1", tourId: "g1", members: [person("m1", "Ana"), person("m2", "Leo")] }),
    "GET /logistics/itineraries/by-tour/g1": () => Response.json({ status: 404, code: "ITINERARY_NOT_FOUND" }, { status: 404 }),
    "GET /logistics/rooming-lists/by-tour/g1": () => Response.json({ content: [hotel], total: 1, size: 100 }),
  }
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${new URL(url).pathname.replace("/api/v1", "")}`
    if (key === "POST /auth/refresh") return new Response(null, { status: 401 })
    if (init?.method && init.method !== "GET") sent.push({ key, body: init.body && JSON.parse(init.body as string) })
    return replies[key]?.() ?? Response.json([])
  })
})

test("avisa de quien no tiene habitación y enlaza a su pestaña", async () => {
  render(<TourPage />)
  expect(await screen.findByText("2 personas sin habitación")).toBeVisible()
  expect(screen.getByRole("link", { name: /Repartir/ })).toHaveAttribute("href", "?tab=hoteles")
  expect(screen.getByRole("tab", { name: "Hoteles · 1" })).toHaveAttribute("aria-selected", "true")
})

test("si no caben, lo explica en vez de enseñar el error del servidor", async () => {
  const { EditorialToaster } = await import("@/components/ui/editorial-toaster")
  replies["POST /logistics/rooming-lists/h1/generate-assignments"] = () =>
    Response.json({ status: 422, code: "INSUFFICIENT_ROOM_ALLOTMENT", detail: "x" }, { status: 422 })
  render(<><TourPage /><EditorialToaster /></>)
  await userEvent.click(await screen.findByRole("button", { name: "Repartir automáticamente" }))
  expect(await screen.findByText(/no cabe todo el grupo/)).toBeInTheDocument()
})

test("al apuntar una necesidad avisa de que puede ser un dato de salud, y se guarda con el resto del grupo", async () => {
  query = "tab=grupo"
  render(<TourPage />)
  const user = userEvent.setup()
  await user.click(await screen.findByRole("button", { name: "Abrir a Ana" }))
  expect(screen.getByText(/Pueden ser datos de salud/)).toBeVisible()
  await user.click(screen.getByRole("button", { name: "+ Añadir necesidad" }))
  await user.type(screen.getByLabelText("Necesidad 1"), "Vegetariana")
  await user.click(screen.getByRole("button", { name: "Guardar" }))
  await vi.waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0].body).toMatchObject({ members: [{ id: "m1", needs: [{ type: "DIETARY", description: "Vegetariana" }] }, { id: "m2", needs: [] }] })
})
