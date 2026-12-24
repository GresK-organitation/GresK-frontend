import { BadgeCheck, Clock } from "lucide-react"
import { editorialStatusBadge } from "@/components/ui/editorial"
import type { VerificationStatus } from "@/lib/api/types/venue"

/** Sello de la ficha técnica: verificada por Gresk (negro) o pendiente de revisión (naranja con borde). */
export function VenueVerificationBadge({ status }: { status: VerificationStatus }) {
  const verified = status === "VERIFIED"
  return (
    <span className={`inline-flex items-center gap-1 ${editorialStatusBadge(verified ? "success" : "warning")}`}>
      {verified ? <BadgeCheck className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
      {verified ? "Verificado por Gresk" : "Pendiente de verificar"}
    </span>
  )
}
