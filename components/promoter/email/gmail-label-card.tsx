"use client"

import { useState } from "react"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_INPUT } from "@/components/ui/editorial"
import { useLoad } from "@/hooks/use-load"
import { chooseGmailLabel, getGmailLabels, syncGmailNow } from "@/lib/api/email"
import type { GmailLabel, GmailStatus } from "@/lib/api/types/email"
import { errorMessage, toast } from "@/lib/toast"

/** Qué correos puede leer GresK: los que lleven la etiqueta de Gmail que se elija aquí. */
export function GmailLabelCard({ label, onChange }: { label: GmailLabel | null; onChange: (status: GmailStatus) => void }) {
  const { data: labels, error, loading, reload } = useLoad("gmail-labels", getGmailLabels)
  const [picked, setPicked] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const missing = label !== null && labels !== undefined && !labels.some((l) => l.id === label.id)
  const value = picked ?? (missing ? "" : (label?.id ?? ""))

  async function save() {
    setSaving(true)
    try {
      onChange(await chooseGmailLabel(value))
      setPicked(null)
    } catch (e) {
      toast.error(errorMessage(e, "No se ha podido guardar la etiqueta."))
      setSaving(false)
      return
    }
    try {
      const read = await syncGmailNow()
      toast.success(read === 0 ? "Etiqueta guardada. Todavía no hay correos con ella." : `Etiqueta guardada. Correos leídos: ${read}.`)
    } catch {
      // La etiqueta ya está guardada: los correos llegarán en la siguiente lectura
      toast.success("Etiqueta guardada. Los correos irán llegando en unos minutos.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={`border bg-white p-6 ${label && !missing ? "border-black" : "border-2 border-[#FF3B00]"}`}>
      <h2 className="font-sans text-lg! font-black tracking-tight text-black">Qué correos lee GresK</h2>
      <p className="mt-1 text-sm text-black/70">
        {missing
          ? `La etiqueta «${label.name}» ya no está en tu Gmail y no entra ningún correo. Elige otra.`
          : label
            ? `Solo las conversaciones con la etiqueta «${label.name}». Las demás no se abren.`
            : "Ninguno hasta que elijas una etiqueta de tu Gmail. Solo se leerán las conversaciones que la lleven."}
      </p>

      {error ? (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 text-sm font-bold text-[#c42e00]">
          {error.message}
          <button onClick={reload} className={EDITORIAL_BTN}>
            Reintentar
          </button>
        </div>
      ) : labels?.length === 0 ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-black">
          Todavía no tienes etiquetas. Crea una en Gmail, por ejemplo «Conciertos», y vuelve aquí.
          <button onClick={reload} disabled={loading} className={EDITORIAL_BTN}>
            Ya la he creado
          </button>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 basis-56 text-sm font-bold text-black">
            Etiqueta de Gmail
            <select
              value={value}
              onChange={(e) => setPicked(e.target.value)}
              disabled={loading || saving}
              className={`mt-1 w-full ${EDITORIAL_INPUT}`}
            >
              <option value="" disabled>
                {loading ? "Cargando…" : "Elige una"}
              </option>
              {labels?.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          <button onClick={save} disabled={saving || !value || value === label?.id} className={EDITORIAL_BTN_INVERSE}>
            {saving ? "Leyendo correos…" : "Guardar"}
          </button>
        </div>
      )}

      <p className="mt-4 text-xs text-black/65">
        Puedes etiquetar a mano o{" "}
        <a href="https://support.google.com/mail/answer/6579?hl=es" target="_blank" rel="noopener noreferrer" className="underline">
          crear un filtro en Gmail
        </a>{" "}
        que ponga la etiqueta solo a los correos de salas y agencias. Quitarla no borra lo que ya se había leído.
      </p>
    </section>
  )
}
