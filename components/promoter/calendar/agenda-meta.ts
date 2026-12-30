import { Bell, CheckSquare, Clock } from "lucide-react"
import type { CSSProperties, ElementType } from "react"

export const AGENDA_TYPE_META: Record<string, { label: string; icon: ElementType; pill: string }> = {
  TASK:        { label: "Tarea",        icon: CheckSquare, pill: "bg-black text-white" },
  APPOINTMENT: { label: "Cita",         icon: Clock,       pill: "border border-black bg-white text-black" },
  REMINDER:    { label: "Recordatorio", icon: Bell,        pill: "border border-[#FF3B00] bg-white text-[#c42e00]" },
}

export function heatmapStyle(pct: number): CSSProperties {
  // 0% → white (255,255,255) · 100% → dark gray (60,60,60)
  const v = Math.round(255 - (pct / 100) * 195)
  return { backgroundColor: `rgb(${v},${v},${v})` }
}
