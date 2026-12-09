import { redirect } from "next/navigation"

// El listado de eventos se unificó con el de shows en /promoter/productions
// (mismo concierto, producción interna + ficha pública en una sola tarjeta).
// La cotización de cada evento sigue en /promoter/events/[id]/quote.
export default function EventsPage() {
  redirect("/promoter/productions")
}
