import { getEvent, updateEvent } from "@/lib/api/event"
import type { ShowResponse } from "@/lib/api/types/show"

/**
 * El backend NO propaga a la ficha pública (Event) los cambios de nombre/fecha
 * (`PUT /shows/{id}`) ni de recinto (`PUT /shows/{id}/venue`): el Event conserva el
 * título, la fecha y el recinto con los que se creó. Estos helpers los reenvían
 * con `PUT /events/{id}` (patch parcial) para que producción y ficha no diverjan.
 * Devuelven un aviso en texto si hay algo que el promotor deba revisar, o null.
 */

export async function syncListingDetails(show: ShowResponse): Promise<string | null> {
  const eventId = show.linkedMarketplaceEventId
  if (!eventId) return null
  try {
    await updateEvent(eventId, {
      title: show.name,
      ...(show.scheduledDate ? { eventDate: show.scheduledDate } : {}),
    })
    return null
  } catch (e) {
    return `La producción se guardó, pero no se pudo actualizar la ficha pública: ${e instanceof Error ? e.message : "error desconocido"}`
  }
}

export async function syncListingVenue(show: ShowResponse): Promise<string | null> {
  const eventId = show.linkedMarketplaceEventId
  const venue = show.venueBooking
  if (!eventId || !venue) return null
  try {
    const event = await getEvent(eventId)
    const overCapacity = event.totalCapacity > venue.confirmedCapacity
    await updateEvent(eventId, {
      venueId: venue.venueId,
      ...(overCapacity ? { totalCapacity: venue.confirmedCapacity } : {}),
    })
    return overCapacity
      ? `Aforo a la venta reducido de ${event.totalCapacity.toLocaleString("es-ES")} a ${venue.confirmedCapacity.toLocaleString("es-ES")} para respetar el nuevo recinto.`
      : null
  } catch (e) {
    return `El recinto se asignó, pero no se pudo actualizar la ficha pública: ${e instanceof Error ? e.message : "error desconocido"}`
  }
}
