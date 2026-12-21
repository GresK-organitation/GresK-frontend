import { redirect } from "next/navigation"

/** Dirección antigua del resumen: ahora es la ficha del concierto, que ya sabe si ha terminado. */
export default async function EventRecapRedirect({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params
  redirect(`/events/${eventId}`)
}
