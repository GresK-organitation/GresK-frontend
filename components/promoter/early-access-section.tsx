"use client"

import { useEffect, useState } from "react"
import { CheckCircle2, AlertTriangle } from "lucide-react"
import { getEvent, updateEarlyAccess } from "@/lib/api/event"
import type { PassportLevel } from "@/lib/api/types/passport"
import { ApiError } from "@/lib/api/client"
import { EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, EDITORIAL_INPUT, editorialTabClass } from "@/components/ui/editorial"

const LEVELS: { label: string; value: PassportLevel }[] = [
  { label: "Bronce",  value: "BRONZE" },
  { label: "Plata",   value: "SILVER" },
  { label: "Oro",     value: "GOLD" },
  { label: "Platino", value: "PLATINUM" },
]

// Configura el Acceso anticipado del Event vinculado a un show — fuera del wizard
// de creación, editable en cualquier momento una vez existe el Event.
export function EarlyAccessSection({ eventId }: { eventId: string }) {
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const [minLevel, setMinLevel] = useState<PassportLevel>("SILVER")
  const [quota, setQuota] = useState("")
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getEvent(eventId)
      .then((e) => {
        setEnabled(e.earlyAccessEnabled ?? false)
        setMinLevel((e.earlyAccessMinLevel as PassportLevel) ?? "SILVER")
        setQuota(e.earlyAccessQuota != null ? String(e.earlyAccessQuota) : "")
      })
      .catch(() => {})
      .finally(() => setLoaded(true))
  }, [eventId])

  async function handleSave() {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      await updateEarlyAccess(eventId, {
        enabled,
        minLevel,
        quota: parseInt(quota, 10) || 0,
      })
      setSaved(true)
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        setError("Este evento no pertenece a tu cuenta de promotora.")
      } else {
        setError(e instanceof Error ? e.message : "Error al guardar el acceso anticipado")
      }
    } finally {
      setSaving(false)
    }
  }

  if (!loaded) return null

  return (
    <section className={`mb-6 p-6 ${EDITORIAL_CARD}`}>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-4 text-left">
        <div>
          <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">
            <span className="text-[#c42e00]">{"//"}</span> Acceso anticipado
          </h2>
          <p className="mt-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
            Da acceso anticipado a fans con nivel de Pasaporte Digital suficiente.
          </p>
        </div>
        <span className="shrink-0 font-mono text-xs font-bold uppercase tracking-widest text-black">{open ? "Ocultar" : "Mostrar"}</span>
      </button>

      {open && (
        <div className="mt-5 space-y-4">
          <button onClick={() => setEnabled((v) => !v)} className={editorialTabClass(enabled)}>
            {enabled ? "[ ✓ ] Activado" : "[   ] Desactivado"}
          </button>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Nivel mínimo</span>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {LEVELS.map((l) => (
                  <button
                    key={l.value}
                    onClick={() => setMinLevel(l.value)}
                    className={editorialTabClass(minLevel === l.value)}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Cupo</span>
              <input
                type="number"
                min="0"
                value={quota}
                onChange={(e) => setQuota(e.target.value)}
                className={`mt-1.5 ${EDITORIAL_INPUT}`}
              />
            </label>
          </div>

          {error && (
            <p className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {error}
            </p>
          )}
          {saved && (
            <p className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-widest text-black">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Configuración guardada
            </p>
          )}

          <button onClick={handleSave} disabled={saving} className={EDITORIAL_BTN_INVERSE}>
            {saving ? "Guardando…" : "Guardar acceso anticipado"}
          </button>
        </div>
      )}
    </section>
  )
}
