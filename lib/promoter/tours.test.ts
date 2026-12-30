import { describe, expect, test } from "vitest"
import type { BookingResponse } from "@/lib/api/types/booking"
import type { ItinerarySegment, RoomingListResponse, TourLeg, TourResponse, TravelPartyMember } from "@/lib/api/types/logistics"
import {
  changesRooms, formatRange, fromMadridTime, guessRole, hasUnwantedPair, nights, roomSlots, stayCost,
  toAssignments, toLegs, toMadridTime, tourGaps, tripsByDay, withoutRoom, type TourPlan,
} from "./tours"

const member = (id: string, extra: Partial<TravelPartyMember> = {}): TravelPartyMember => ({
  id, personType: "CREW", personId: `p-${id}`, displayName: id, role: "OTHER", needs: [], active: true,
  roomingPreference: { preferredRoomType: null, preferredRoommateId: null, doNotShareWith: [] }, ...extra,
})
const trip = (departureAt: string, travelerIds: string[] = ["ana"]) =>
  ({ id: departureAt, departureAt, departureLocation: "Barcelona", arrivalLocation: "València", travelerIds }) as ItinerarySegment
const hotel = (extra: Partial<RoomingListResponse> = {}) => ({
  id: "h1", hotelName: "Hotel Uno", checkInDate: "2027-03-05", checkOutDate: "2027-03-07",
  allotments: [{ roomType: "TWIN", quantity: 2, costAmount: 80.5, currency: "EUR" }], assignments: [], ...extra,
}) as RoomingListResponse
const leg: TourLeg = { bookingId: "b1", sequenceOrder: 1, showDate: "2027-03-05", venueName: "Sala Uno", venueCity: "Madrid" }
const plan = (extra: Partial<TourPlan> = {}, tour: Partial<TourResponse> = {}): TourPlan => ({
  tour: { status: "PLANNED", startDate: "2027-03-05", endDate: "2027-03-07", legs: [leg], ...tour } as TourResponse,
  members: [member("ana")], trips: [], hotels: [], ...extra,
})

test("el puesto de la ficha propone un papel, con o sin tildes", () => {
  expect(["Tour manager", "Técnica de sonido", "Iluminación", "Conductora", "Regidora"].map(guessRole))
    .toEqual(["TOUR_MANAGER", "SOUND_ENGINEER", "LIGHTING_TECH", "DRIVER", "OTHER"])
})

describe("fechas", () => {
  test("un periodo solo repite el año si cambia", () => {
    expect(formatRange("2027-03-05", "2027-04-02")).toBe("5 mar – 2 abr 2027")
    expect(formatRange("2026-12-30", "2027-01-02")).toBe("30 dic 2026 – 2 ene 2027")
    expect(formatRange("2027-03-05", "2027-03-05")).toBe("5 mar 2027")
  })

  test("las noches no dependen del cambio de hora", () => {
    expect(nights("2027-03-27", "2027-03-29")).toBe(2)
  })

  test("las horas se escriben y se leen en hora de Madrid", () => {
    expect(fromMadridTime("2027-01-15T10:00")).toBe("2027-01-15T09:00:00.000Z")
    expect(fromMadridTime("2027-07-15T10:00")).toBe("2027-07-15T08:00:00.000Z")
    expect(toMadridTime("2027-07-15T22:30:00Z")).toBe("2027-07-16T00:30")
  })

  test("también junto a los dos cambios de hora", () => {
    expect(fromMadridTime("2027-03-28T01:30")).toBe("2027-03-28T00:30:00.000Z")
    expect(fromMadridTime("2027-03-28T03:30")).toBe("2027-03-28T01:30:00.000Z")
    expect(fromMadridTime("2027-10-31T04:00")).toBe("2027-10-31T03:00:00.000Z")
  })

  test("las reservas elegidas se numeran por calendario junto a las que ya estaban", () => {
    const booking = { id: "b0", eventDate: "2027-03-03T23:30:00Z", venueName: "Sala Cero", venueCity: null } as unknown as BookingResponse
    expect(toLegs([booking], [leg]).map((l) => [l.bookingId, l.showDate, l.sequenceOrder])).toEqual([["b0", "2027-03-04", 1], ["b1", "2027-03-05", 2]])
  })

  test("un trayecto de madrugada va a su día de Madrid", () => {
    const days = tripsByDay([trip("2027-03-05T09:00:00Z"), trip("2027-03-05T23:30:00Z"), trip("2027-03-06T10:00:00Z")])
    expect(days.map(([day, trips]) => [day, trips.length])).toEqual([["2027-03-05", 1], ["2027-03-06", 2]])
  })
})

describe("habitaciones", () => {
  const shared = { id: "r1", roomType: "TWIN" as const, occupantIds: ["ana", "leo"], roomNumber: "12" }

  test("salen todas las contratadas, ocupadas o no, y solo se guardan las ocupadas", () => {
    const slots = roomSlots(hotel({ assignments: [shared] }))
    expect(slots.map((s) => [s.label, s.occupantIds.length])).toEqual([["Doble, dos camas · 1", 2], ["Doble, dos camas · 2", 0]])
    expect(toAssignments(slots)).toEqual([shared])
    expect(toAssignments([{ ...slots[0], roomNumber: " " }])[0].roomNumber).toBeNull()
  })

  test("sin cama solo cuenta quien viaja", () => {
    const members = [member("ana"), member("leo"), member("eva"), member("teo", { active: false })]
    expect(withoutRoom(members, [shared]).map((m) => m.id)).toEqual(["eva"])
  })

  test("avisa si duermen juntas dos personas que no querían", () => {
    const leo = member("leo", { roomingPreference: { preferredRoomType: null, preferredRoommateId: null, doNotShareWith: ["ana"] } })
    expect(hasUnwantedPair(["ana", "leo"], [member("ana"), leo])).toBe(true)
    expect(hasUnwantedPair(["leo"], [member("ana"), leo])).toBe(false)
  })

  test("cambiar el precio no cambia las habitaciones; cambiar cuántas, sí", () => {
    const [twin] = hotel().allotments
    expect(changesRooms([twin], [{ ...twin, costAmount: 95 }])).toBe(false)
    expect(changesRooms([twin], [{ ...twin, quantity: 3 }])).toBe(true)
  })

  test("el coste cuenta habitaciones y noches, y no mezcla monedas", () => {
    expect(stayCost(hotel())).toEqual([{ currency: "EUR", amount: 322 }])
    const pounds = { roomType: "SINGLE" as const, quantity: 1, costAmount: 70, currency: "GBP" }
    expect(stayCost(hotel({ allotments: [...hotel().allotments, pounds] }))).toHaveLength(2)
    expect(stayCost(hotel({ allotments: [{ ...pounds, costAmount: 0 }] }))).toEqual([])
  })
})

describe("qué falta", () => {
  const titles = (p: TourPlan) => tourGaps(p).map((g) => g.title)

  test("una gira completa no avisa de nada", () => {
    expect(titles(plan())).toEqual([])
  })

  test("sin fechas ni grupo", () => {
    expect(titles(plan({ members: [] }, { legs: [] }))).toEqual(["La gira no tiene fechas", "No viaja nadie"])
  })

  test("conciertos fuera, trayectos vacíos y gente sin habitación", () => {
    expect(titles(plan({ trips: [trip("2027-03-05T09:00:00Z", [])], hotels: [hotel()] }, { endDate: "2027-03-04" })))
      .toEqual(["Hay conciertos fuera de la gira", "Un trayecto sin viajeros", "1 persona sin habitación"])
  })

  test("una gira cancelada ya no avisa", () => {
    expect(titles(plan({ members: [] }, { status: "CANCELLED" }))).toEqual([])
  })
})
