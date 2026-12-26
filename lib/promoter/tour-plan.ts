import {
  createItinerary,
  createTravelParty,
  getItinerary,
  getRoomingLists,
  getTour,
  getTravelParty,
  updateItinerarySegments,
  updateRoomAssignments,
  updateTravelPartyMembers,
} from "@/lib/api/logistics"
import type { ItinerarySegment, ItinerarySegmentPayload, TravelPartyMember, TravelPartyMemberPayload } from "@/lib/api/types/logistics"
import type { TourPlan } from "./tours"

/*
 * La API guarda el grupo y los trayectos enteros, no persona a persona. Aquí cada cambio parte de lo último que hay guardado,
 * para no deshacer lo que se haya cambiado en otra pestaña, y crea el grupo o el itinerario la primera vez.
 */

export async function loadTourPlan(tourId: string): Promise<TourPlan> {
  const [tour, party, itinerary, hotels] = await Promise.all([
    getTour(tourId), getTravelParty(tourId), getItinerary(tourId), getRoomingLists(tourId),
  ])
  return { tour, members: party?.members ?? [], trips: itinerary?.segments ?? [], hotels }
}

export async function changeMembers(tourId: string, change: (members: TravelPartyMember[]) => TravelPartyMemberPayload[]): Promise<void> {
  const party = (await getTravelParty(tourId)) ?? (await createTravelParty(tourId))
  await updateTravelPartyMembers(party.id, change(party.members))
}

export async function changeTrips(tourId: string, change: (trips: ItinerarySegment[]) => ItinerarySegmentPayload[]): Promise<void> {
  const itinerary = (await getItinerary(tourId)) ?? (await createItinerary(tourId))
  await updateItinerarySegments(itinerary.id, change(itinerary.segments))
}

/**
 * Saca a alguien de sus trayectos y sus habitaciones. El backend no lo hace al quitarlo del grupo, y en el libro y en el reparto
 * quedaría su id en lugar de su nombre. Va antes que el cambio en el grupo: si algo falla a medias, sigue en la lista y se repite.
 */
async function freePlaces(tourId: string, memberId: string): Promise<void> {
  const [itinerary, hotels] = await Promise.all([getItinerary(tourId), getRoomingLists(tourId)])
  if (itinerary?.segments.some((trip) => trip.travelerIds.includes(memberId))) {
    await updateItinerarySegments(itinerary.id, itinerary.segments.map((trip) => ({ ...trip, travelerIds: without(trip.travelerIds, memberId) })))
  }
  for (const hotel of hotels) {
    if (!hotel.assignments.some((room) => room.occupantIds.includes(memberId))) continue
    await updateRoomAssignments(hotel.id, hotel.assignments
      .map((room) => ({ ...room, occupantIds: without(room.occupantIds, memberId) }))
      .filter((room) => room.occupantIds.length > 0))
  }
}

export async function saveMember(tourId: string, member: TravelPartyMember): Promise<void> {
  if (!member.active) await freePlaces(tourId, member.id)
  await changeMembers(tourId, (members) => members.map((m) => (m.id === member.id ? member : m)))
}

export async function removeMember(tourId: string, memberId: string): Promise<void> {
  await freePlaces(tourId, memberId)
  await changeMembers(tourId, (members) => members.filter((m) => m.id !== memberId).map((m) => ({
    ...m,
    roomingPreference: {
      ...m.roomingPreference,
      preferredRoommateId: m.roomingPreference.preferredRoommateId === memberId ? null : m.roomingPreference.preferredRoommateId,
      doNotShareWith: without(m.roomingPreference.doNotShareWith, memberId),
    },
  })))
}

const without = (ids: string[], id: string) => ids.filter((other) => other !== id)
