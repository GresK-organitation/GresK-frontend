import type { ShowResponse } from "@/lib/api/types/show"

/** Lo que se pregunta antes de cancelar una producción. A la venta, cancela también el concierto y sus entradas. */
export function cancelWarning(show: Pick<ShowResponse, "name" | "status">): string {
  const name = show.name ? `«${show.name}»` : "esta producción"
  if (show.status === "EN_VENTA") {
    return `¿Cancelar ${name}? El concierto dejará de venderse, sus entradas dejarán de valer y habrá que devolver lo pagado. No se puede deshacer.`
  }
  return `¿Descartar ${name}? Pasará a «Cancelada» y dejará de aparecer entre las próximas.`
}
