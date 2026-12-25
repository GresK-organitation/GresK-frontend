import { beforeEach, expect, test, vi } from "vitest"
import * as api from "@/lib/api/logistics"
import type { ItineraryResponse, RoomingListResponse, TravelPartyMember, TravelPartyResponse } from "@/lib/api/types/logistics"
import { changeMembers, changeTrips, loadTourPlan, removeMember, saveMember } from "./tour-plan"

vi.mock("@/lib/api/logistics")
const mocked = vi.mocked(api)

const member = (id: string, extra: Partial<TravelPartyMember> = {}): TravelPartyMember => ({
  id, personType: "CREW", personId: `p-${id}`, displayName: id, role: "OTHER", needs: [], active: true,
  roomingPreference: { preferredRoomType: null, preferredRoommateId: null, doNotShareWith: [] }, ...extra,
})
const ana = member("ana", { roomingPreference: { preferredRoomType: null, preferredRoommateId: "leo", doNotShareWith: ["leo", "eva"] } })
const party = { id: "g1", members: [ana, member("leo")] } as TravelPartyResponse
const itinerary = { id: "i1", segments: [{ id: "t1", travelerIds: ["ana", "leo"] }] } as ItineraryResponse
const rooms = (id: string, ...occupants: string[][]) =>
  ({ id, assignments: occupants.map((occupantIds, i) => ({ id: `${id}-${i}`, occupantIds })) }) as RoomingListResponse

beforeEach(() => {
  vi.resetAllMocks()
  mocked.getTravelParty.mockResolvedValue(party)
  mocked.getItinerary.mockResolvedValue(itinerary)
  mocked.getRoomingLists.mockResolvedValue([rooms("h1", ["ana", "leo"]), rooms("h2", ["leo"], ["ana"]), rooms("h3", ["ana"])])
})

test("una gira recién creada no tiene grupo ni trayectos, y no es un error", async () => {
  mocked.getTravelParty.mockResolvedValue(null)
  mocked.getItinerary.mockResolvedValue(null)
  mocked.getRoomingLists.mockResolvedValue([])
  expect(await loadTourPlan("g")).toMatchObject({ members: [], trips: [], hotels: [] })
})

test("el grupo y el itinerario se crean la primera vez que se guardan", async () => {
  mocked.getTravelParty.mockResolvedValue(null)
  mocked.getItinerary.mockResolvedValue(null)
  mocked.createTravelParty.mockResolvedValue({ id: "nuevo", members: [] as TravelPartyMember[] } as TravelPartyResponse)
  mocked.createItinerary.mockResolvedValue({ id: "nuevo", segments: [] as ItineraryResponse["segments"] } as ItineraryResponse)
  await changeMembers("g", () => [ana])
  await changeTrips("g", (trips) => trips)
  expect(mocked.updateTravelPartyMembers).toHaveBeenCalledWith("nuevo", [ana])
  expect(mocked.updateItinerarySegments).toHaveBeenCalledWith("nuevo", [])
})

test("quitar a alguien lo saca antes de trayectos y habitaciones, y de las preferencias de los demás", async () => {
  await removeMember("g", "leo")
  expect(mocked.updateItinerarySegments).toHaveBeenCalledWith("i1", [{ id: "t1", travelerIds: ["ana"] }])
  // h3 no se toca: no dormía allí.
  expect(mocked.updateRoomAssignments.mock.calls).toEqual([
    ["h1", [{ id: "h1-0", occupantIds: ["ana"] }]],
    ["h2", [{ id: "h2-1", occupantIds: ["ana"] }]],
  ])
  expect(mocked.updateTravelPartyMembers).toHaveBeenCalledWith("g1", [
    { ...ana, roomingPreference: { preferredRoomType: null, preferredRoommateId: null, doNotShareWith: ["eva"] } },
  ])
  expect(mocked.updateRoomAssignments.mock.invocationCallOrder[1]).toBeLessThan(mocked.updateTravelPartyMembers.mock.invocationCallOrder[0])
})

test("si no se le puede sacar de una habitación, sigue en el grupo", async () => {
  mocked.updateRoomAssignments.mockRejectedValue(new Error("sin red"))
  await expect(removeMember("g", "leo")).rejects.toThrow("sin red")
  expect(mocked.updateTravelPartyMembers).not.toHaveBeenCalled()
})

test("quien deja de viajar libera sus plazas; quien solo cambia de papel, no", async () => {
  await saveMember("g", member("leo", { role: "DRIVER" }))
  expect(mocked.updateItinerarySegments).not.toHaveBeenCalled()
  expect(mocked.updateTravelPartyMembers).toHaveBeenLastCalledWith("g1", [ana, member("leo", { role: "DRIVER" })])
  await saveMember("g", member("leo", { active: false }))
  expect(mocked.updateItinerarySegments).toHaveBeenCalledOnce()
  expect(mocked.updateRoomAssignments).toHaveBeenCalledTimes(2)
})
