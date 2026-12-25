"use client"

import { useState } from "react"
import { Loader2, CheckCircle2, Circle } from "lucide-react"
import { completeMilestone, skipMilestone } from "@/lib/api/booking"
import type { BookingResponse } from "@/lib/api/types/booking"
import { EDITORIAL_CARD, SectionHeading } from "@/components/ui/editorial"
import { toast } from "@/lib/toast"

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
}

export function BookingMilestones({ booking, onChange }: {
  booking: BookingResponse
  onChange: (booking: BookingResponse) => void
}) {
  const [saving, setSaving] = useState<string | null>(null)

  async function update(milestoneId: string, action: typeof completeMilestone) {
    try {
      setSaving(milestoneId)
      onChange(await action(booking.id, milestoneId))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se ha podido guardar el hito")
    } finally {
      setSaving(null)
    }
  }

  const requiredMilestones = booking.milestones.filter((m) => m.status !== "SKIPPED")
  const completedCount = requiredMilestones.filter((m) => m.status === "COMPLETED").length
  const completionPercent = requiredMilestones.length > 0
    ? Math.round((completedCount / requiredMilestones.length) * 100)
    : 0

  return (
    <section className="mb-10">
      <SectionHeading index="01" title="Hitos" note={`${completionPercent}% completado`} />
      <div className={`p-6 ${EDITORIAL_CARD}`}>
        <div className="mb-4 h-2 w-full overflow-hidden border border-black bg-white">
          <div
            className="h-full bg-black transition-all duration-500"
            style={{ width: `${completionPercent}%` }}
          />
        </div>

        {booking.milestones.length === 0 && (
          <p className="font-mono text-xs uppercase tracking-widest text-black/65">Sin hitos definidos.</p>
        )}

        <div className="space-y-2">
          {[...booking.milestones]
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
            .map((m) => (
              <div
                key={m.milestoneId}
                className={`flex items-center gap-3 border p-3 transition-colors ${
                  m.status !== "PENDING" ? "border-black/15 bg-[#F4F1EA]" : "border-black bg-white"
                }`}
              >
                <button
                  onClick={() => m.status === "PENDING" && update(m.milestoneId, completeMilestone)}
                  disabled={m.status !== "PENDING" || saving === m.milestoneId}
                  aria-label="Completar hito"
                  className="shrink-0 disabled:opacity-50"
                >
                  {saving === m.milestoneId ? (
                    <Loader2 className="h-5 w-5 animate-spin text-black/60" />
                  ) : m.status === "COMPLETED" ? (
                    <CheckCircle2 className="h-5 w-5 text-black" />
                  ) : (
                    <Circle className="h-5 w-5 text-black/60 hover:text-[#c42e00]" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-semibold ${m.status !== "PENDING" ? "text-black/60 line-through" : "text-black"}`}>
                    {m.title}
                  </p>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-black/65">
                    {formatDate(m.dueDate)}{m.status === "SKIPPED" ? " · omitido" : ""}
                  </p>
                </div>
                {m.status === "PENDING" && (
                  <button
                    onClick={() => update(m.milestoneId, skipMilestone)}
                    disabled={saving === m.milestoneId}
                    className="shrink-0 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65 transition-colors hover:text-[#c42e00]"
                  >
                    Omitir
                  </button>
                )}
              </div>
            ))}
        </div>
      </div>
    </section>
  )
}
