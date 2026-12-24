import { AlertTriangle, Megaphone, ShieldOff } from "lucide-react"
import { TASTEMAKER_TYPE_LABELS } from "@/lib/api/tastemaker"
import type { TastemakerStatus, TastemakerType, RecommendationStatus } from "@/lib/api/types/tastemaker"

export function TastemakerTypeBadge({ type }: { type: TastemakerType }) {
  return (
    <span className="rounded-full border border-gray-200 bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-gray-600">
      {TASTEMAKER_TYPE_LABELS[type]}
    </span>
  )
}

export function TastemakerStatusBadge({ status }: { status: TastemakerStatus }) {
  if (status === "VERIFIED") return null
  return (
    <span className="flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-gray-500">
      <ShieldOff className="h-2.5 w-2.5" /> Revocado
    </span>
  )
}

const RECOMMENDATION_STATUS_LABELS: Record<RecommendationStatus, string> = {
  DRAFT: "Borrador",
  PUBLISHED: "Publicada",
  RETRACTED: "Retirada",
}

export function RecommendationStatusBadge({ status }: { status: RecommendationStatus }) {
  const classes =
    status === "PUBLISHED"
      ? "bg-black text-white"
      : status === "DRAFT"
        ? "border border-gray-300 bg-white text-gray-600"
        : "bg-gray-100 text-gray-400 line-through"
  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest ${classes}`}>
      {RECOMMENDATION_STATUS_LABELS[status]}
    </span>
  )
}

export function SponsoredBadge() {
  return (
    <span className="flex items-center gap-1 rounded-full bg-black px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
      <Megaphone className="h-2.5 w-2.5" /> Contenido patrocinado
    </span>
  )
}

export function ConflictOfInterestNotice() {
  return (
    <p className="flex items-center gap-1.5 rounded-2xl bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-600">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-gray-500" />
      Posible conflicto de interés con este creador
    </p>
  )
}
