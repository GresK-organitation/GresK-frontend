import { beforeEach, expect, test, vi } from "vitest"
import { getEvent, updateEvent } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import type { ShowResponse } from "@/lib/api/types/show"
import { syncListingDetails, syncListingVenue } from "./listing-sync"

vi.mock("@/lib/api/event")

const show = (extra: Partial<ShowResponse> = {}) =>
  ({ name: "Noche", scheduledDate: "2027-05-01T20:00:00Z", linkedMarketplaceEventId: "e", venueBooking: { venueId: "v", confirmedCapacity: 300 }, ...extra }) as ShowResponse
const onSale = (totalCapacity: number) => vi.mocked(getEvent).mockResolvedValue({ totalCapacity } as EventResponse)

beforeEach(() => vi.clearAllMocks())

test("sin ficha pública no hay nada que reenviar", async () => {
  expect(await syncListingDetails(show({ linkedMarketplaceEventId: null }))).toBeNull()
  expect(await syncListingVenue(show({ venueBooking: null }))).toBeNull()
  expect(updateEvent).not.toHaveBeenCalled()
})

test("el nombre y la fecha llegan a la ficha; una fecha vacía no borra la suya", async () => {
  expect(await syncListingDetails(show())).toBeNull()
  expect(updateEvent).toHaveBeenLastCalledWith("e", { title: "Noche", eventDate: "2027-05-01T20:00:00Z" })
  await syncListingDetails(show({ scheduledDate: null }))
  expect(updateEvent).toHaveBeenLastCalledWith("e", { title: "Noche" })
})

test("un recinto más pequeño recorta el aforo a la venta y lo dice", async () => {
  onSale(1500)
  expect(await syncListingVenue(show())).toMatch(/de 1\.?500 a 300/)
  expect(updateEvent).toHaveBeenLastCalledWith("e", { venueId: "v", totalCapacity: 300 })
  onSale(200)
  expect(await syncListingVenue(show())).toBeNull()
  expect(updateEvent).toHaveBeenLastCalledWith("e", { venueId: "v" })
})

test("si la ficha no se puede actualizar se avisa, porque la producción sí se guardó", async () => {
  vi.mocked(updateEvent).mockRejectedValue(new Error("Sin conexión"))
  onSale(100)
  expect(await syncListingDetails(show())).toBe("La producción se guardó, pero no se pudo actualizar la ficha pública: Sin conexión")
  expect(await syncListingVenue(show())).toBe("El recinto se asignó, pero no se pudo actualizar la ficha pública: Sin conexión")
})
