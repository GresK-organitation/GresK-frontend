import { redirect } from "next/navigation"

// El listado de shows se unificó con el de eventos en /promoter/productions
// (mismo concierto, producción interna + ficha pública en una sola tarjeta).
// Las fichas de detalle siguen en /promoter/shows/[id].
export default function ShowsPage() {
  redirect("/promoter/productions")
}
