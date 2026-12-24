"use client"

import { useEffect, useState } from "react"
import { useParams, useSearchParams } from "next/navigation"
import {
  Loader2,
  AlertCircle,
  Music2,
  Layers,
  Users,
  StickyNote,
  CheckCircle2,
  SlidersHorizontal,
} from "lucide-react"
import { getPublicRider, RIDER_ITEM_CATEGORY_LABELS, isHospitalityCategory } from "@/lib/api/rider"
import type { PublicRiderResponse } from "@/lib/api/types/rider"

const STAGE_ELEMENT_ICONS: Record<string, string> = {
  DRUM_KIT: "🥁", GUITAR_AMP: "🎸", BASS_AMP: "🔊", VOCAL_MIC: "🎤",
  KEYBOARD: "🎹", PIANO: "🎼", MONITOR: "📢", DI_BOX: "🔌",
  STAGE_BOX: "📦", CUSTOM: "⭐",
}

// ── Section wrapper ────────────────────────────────────────────────────────────

function Section({ icon, title, children }: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-3xl border border-gray-200 p-6">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-black text-white">
          {icon}
        </div>
        <h2 className="text-sm font-black uppercase tracking-widest text-black">{title}</h2>
      </div>
      {children}
    </div>
  )
}

function Field({ label, value }: { label: string; value?: string | number | null }) {
  if (!value && value !== 0) return null
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{label}</p>
      <p className="text-sm font-semibold text-black">{value}</p>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PublicRiderPage() {
  const { token } = useParams<{ token: string }>()
  const searchParams = useSearchParams()
  const riderId = searchParams.get("riderId") ?? ""

  const [rider, setRider] = useState<PublicRiderResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(false)

  useEffect(() => {
    const request = riderId
      ? getPublicRider(riderId, token)
      : Promise.reject(new Error("missing riderId"))
    request
      .then(setRider)
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [riderId, token])

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
    </div>
  )

  if (error || !rider) return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white text-center px-4">
      <AlertCircle className="h-10 w-10 text-gray-300" />
      <p className="font-black text-black">Rider no disponible</p>
      <p className="text-sm text-gray-400">Este enlace puede haber expirado o ser incorrecto.</p>
    </div>
  )

  const sd = rider.stageDimensions
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-200 px-4 py-6 md:px-8">
        <div className="mx-auto max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
            Rider · GresK
          </p>
          <h1 className="text-3xl font-black text-black">{rider.name}</h1>
          <div className="mt-2 flex items-center gap-3">
            <span className="rounded-full bg-black px-3 py-0.5 text-xs font-bold text-white">
              {rider.status === "PUBLISHED" ? "Listo" : "Borrador"}
            </span>
            <span className="text-xs text-gray-400">Actualizado el {new Date(rider.updatedAt).toLocaleDateString("es-ES")}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 py-8 md:px-8 pb-16">

        {/* Sound check */}
        {(rider.soundCheckDurationMinutes || rider.soundCheckNotes) && (
          <Section icon={<Music2 className="h-3.5 w-3.5" />} title="Sound Check">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Duración" value={rider.soundCheckDurationMinutes ? `${rider.soundCheckDurationMinutes} min` : null} />
            </div>
            {rider.soundCheckNotes && (
              <p className="mt-3 text-sm text-gray-600 whitespace-pre-wrap">{rider.soundCheckNotes}</p>
            )}
          </Section>
        )}

        {/* Ítems: apartado técnico y de hospitalidad */}
        {([
          ["Técnico", rider.lineItems.filter((i) => !isHospitalityCategory(i.category))],
          ["Hospitalidad", rider.lineItems.filter((i) => isHospitalityCategory(i.category))],
        ] as const).map(([title, items]) =>
          items.length === 0 && !(title === "Hospitalidad" && rider.hospitalityNotes) ? null : (
            <Section key={title} icon={<Layers className="h-3.5 w-3.5" />} title={title}>
              {[...new Set(items.map((i) => i.category))].map((cat) => (
                <div key={cat} className="mb-4 last:mb-0">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                    {RIDER_ITEM_CATEGORY_LABELS[cat]}
                  </p>
                  <div className="space-y-2">
                    {items.filter((i) => i.category === cat).map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-3">
                        <div>
                          <span className="font-semibold text-black">
                            {item.quantity > 1 ? `${item.quantity}× ` : ""}{item.description}
                          </span>
                          {(item.attributes.brand || item.attributes.model) && (
                            <span className="ml-2 text-gray-400">
                              {[item.attributes.brand, item.attributes.model].filter(Boolean).join(" · ")}
                            </span>
                          )}
                          {item.notes && <p className="text-xs text-gray-500">{item.notes}</p>}
                          {item.approvedAlternative && (
                            <p className="text-xs text-gray-500">Sustitución aprobada: {item.approvedAlternative}</p>
                          )}
                        </div>
                        {item.required && (
                          <span className="shrink-0 rounded-full bg-black px-2 py-0.5 text-[9px] font-bold text-white">
                            Obligatorio
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {title === "Hospitalidad" && rider.hospitalityNotes && (
                <p className="mt-3 whitespace-pre-wrap text-sm text-gray-600">{rider.hospitalityNotes}</p>
              )}
            </Section>
          ),
        )}

        {/* Stage */}
        {(sd || rider.stageElements.length > 0) && (
          <Section icon={<SlidersHorizontal className="h-3.5 w-3.5" />} title="Escenario">
            {sd && (
              <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Field label="Ancho" value={sd.widthMeters ? `${sd.widthMeters} m` : null} />
                <Field label="Profundidad" value={sd.depthMeters ? `${sd.depthMeters} m` : null} />
                <Field label="Alt. mínima" value={sd.minHeightMeters ? `${sd.minHeightMeters} m` : null} />
                <Field label="Tomas corriente" value={sd.powerOutlets} />
                {sd.hasDrumRiser && (
                  <div className="col-span-2 flex items-center gap-1.5 text-sm font-semibold text-black">
                    <CheckCircle2 className="h-4 w-4" /> Drum riser necesario
                  </div>
                )}
              </div>
            )}

            {rider.stageElements.length > 0 && (
              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                  Stage plot ({rider.stageElements.length} elementos)
                </p>
                {/* Visual stage plot */}
                <div className="rounded-2xl border border-gray-200 bg-gray-50 p-1">
                  <div className="py-1 text-center text-[10px] font-bold uppercase tracking-widest text-gray-400">Público</div>
                  <div className="relative h-56 w-full rounded-xl bg-white border border-gray-100 overflow-hidden">
                    <div className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 text-[9px] font-bold uppercase tracking-widest text-gray-200">
                      Escenario
                    </div>
                    {rider.stageElements.map((el) => (
                      <div
                        key={el.elementId}
                        className="absolute flex flex-col items-center gap-0.5"
                        style={{
                          left: `${el.xPercent}%`,
                          top: `${el.yPercent}%`,
                          transform: `translate(-50%, -50%) rotate(${el.rotationDegrees}deg)`,
                        }}
                      >
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-black text-xl shadow-md">
                          {STAGE_ELEMENT_ICONS[el.type] ?? "⭐"}
                        </div>
                        {el.label && (
                          <span
                            className="text-[9px] font-semibold text-black"
                            style={{ transform: `rotate(-${el.rotationDegrees}deg)` }}
                          >
                            {el.label}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="py-1 text-center text-[10px] font-bold uppercase tracking-widest text-gray-400">Fondo escenario</div>
                </div>
              </div>
            )}
          </Section>
        )}

        {/* Staff */}
        {rider.staff.length > 0 && (
          <Section icon={<Users className="h-3.5 w-3.5" />} title="Personal técnico">
            <div className="grid grid-cols-2 gap-3">
              {rider.staff.map((member, i) => (
                <div key={i} className="rounded-2xl bg-gray-50 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{member.role}</p>
                  <p className="font-semibold text-black">{member.name}</p>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Additional notes */}
        {rider.additionalNotes && (
          <Section icon={<StickyNote className="h-3.5 w-3.5" />} title="Notas técnicas">
            <p className="text-sm text-gray-600 whitespace-pre-wrap">{rider.additionalNotes}</p>
          </Section>
        )}

        {/* Footer */}
        <div className="pt-4 text-center text-xs text-gray-300">
          Generado con GresK
        </div>
      </main>
    </div>
  )
}
