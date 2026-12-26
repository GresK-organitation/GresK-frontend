"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Zap } from "lucide-react"
import { EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"
import { ApiError } from "@/lib/api/client"
import { ContactSection } from "./contact-section"
import type { ArtistDraft, UpdateDraft } from "./draft"
import { IdentitySection } from "./identity-section"
import { PreviewSection } from "./preview-section"
import { ProfessionalSection } from "./professional-section"

/**
 * La ficha de un artista, para el alta y para la edición: todos los apartados a la vista y una única llamada al
 * guardar. A diferencia de la producción, no hay guardado por apartado.
 */
export function ArtistForm({ initial, save, submitLabel }: {
  initial: ArtistDraft
  save: (draft: ArtistDraft) => Promise<unknown>
  submitLabel: string
}) {
  const router = useRouter()
  const [draft, setDraft] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const update: UpdateDraft = (key, value) => setDraft((p) => ({ ...p, [key]: value }))

  const identityComplete = draft.name.trim().length > 0 && draft.origin !== "" && draft.genres.length > 0
  const professionalComplete = draft.bio.trim().length > 0 && draft.status !== ""
  const contactComplete = draft.contact.trim().length > 0
  const canSave = identityComplete && professionalComplete && contactComplete

  async function handleSave() {
    if (!canSave || saving) return
    setSaving(true)
    setSaveError(null)
    try {
      await save(draft)
      router.push("/promoter/artists")
    } catch (e) {
      setSaveError(e instanceof ApiError ? e.message : "Error al guardar el artista. Inténtalo de nuevo.")
      setSaving(false)
    }
  }

  return (
    <>
      <div className="space-y-5">
        <IdentitySection draft={draft} update={update} complete={identityComplete} />
        <ProfessionalSection draft={draft} update={update} complete={professionalComplete} />
        <ContactSection draft={draft} update={update} complete={contactComplete} />
        <PreviewSection draft={draft} />
      </div>

      <div className="mt-8 flex flex-col gap-2 border-t-2 border-black pt-6">
        <button onClick={handleSave} disabled={!canSave || saving} className={`h-14 w-full ${EDITORIAL_BTN_INVERSE}`}>
          {saving ? "Guardando…" : submitLabel} <Zap className="h-4 w-4" />
        </button>
        {saveError && (
          <p role="alert" className="text-center font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">{saveError}</p>
        )}
        {!canSave && !saveError && (
          <p className="text-center font-mono text-[11px] text-black/65">
            Completa nombre, ciudad, géneros, biografía, estado y contacto para poder guardar.
          </p>
        )}
      </div>
    </>
  )
}
