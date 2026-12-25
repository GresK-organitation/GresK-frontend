"use client"

import { useState } from "react"
import { createArtist } from "@/lib/api/artist"
import { ApiError } from "@/lib/api/client"
import { EDITORIAL_BTN_INVERSE, EditorialBackLink, EditorialPageTitle, PromoterPage } from "@/components/ui/editorial"
import { useRouter } from "next/navigation"
import { Zap } from "lucide-react"
import { ContactSection } from "@/components/promoter/artists/new/contact-section"
import { EMPTY_DRAFT, type UpdateDraft } from "@/components/promoter/artists/new/draft"
import { IdentitySection } from "@/components/promoter/artists/new/identity-section"
import { PreviewSection } from "@/components/promoter/artists/new/preview-section"
import { ProfessionalSection } from "@/components/promoter/artists/new/professional-section"

/**
 * Un solo formulario con todos los apartados a la vista. El artista se crea con una única llamada al
 * guardar: a diferencia del show, no hay guardado por apartado.
 */
export default function NewArtistPage() {
  const router = useRouter()
  const [draft, setDraft] = useState(EMPTY_DRAFT)

  const update: UpdateDraft = (key, value) =>
    setDraft((p) => ({ ...p, [key]: value }))

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const identityComplete = draft.name.trim().length > 0 && draft.genres.length > 0
  const professionalComplete = draft.bio.trim().length > 0 && draft.status !== ""
  const contactComplete = draft.contact.trim().length > 0
  const canSave = identityComplete && professionalComplete && contactComplete

  async function handleSave() {
    if (!canSave || saving) return
    setSaving(true)
    setSaveError(null)
    try {
      await createArtist(draft)
      router.push("/promoter/artists")
    } catch (e) {
      setSaveError(e instanceof ApiError ? e.message : "Error al guardar el artista. Inténtalo de nuevo.")
      setSaving(false)
    }
  }

  return (
    <PromoterPage>
        <EditorialBackLink href="/promoter/artists" label="ARTISTAS" />
        <EditorialPageTitle eyebrow="Nuevo artista" title={draft.name || "Sin nombre"} />

        <p className="mb-6 font-mono text-xs text-black/60">
          Rellena cada apartado — todos son visibles a la vez, sin pasos. Guarda el artista cuando lo tengas completo.
        </p>

        <div className="space-y-5">
          <IdentitySection draft={draft} update={update} complete={identityComplete} />
          <ProfessionalSection draft={draft} update={update} complete={professionalComplete} />
          <ContactSection draft={draft} update={update} complete={contactComplete} />
          <PreviewSection draft={draft} />
        </div>

        {/* CTA final */}
        <div className="mt-8 flex flex-col gap-2 border-t-2 border-black pt-6">
          <button
            onClick={handleSave}
            disabled={!canSave || saving}
            className={`h-14 w-full ${EDITORIAL_BTN_INVERSE}`}
          >
            {saving ? "Guardando…" : "Guardar artista"} <Zap className="h-4 w-4" />
          </button>
          {saveError && (
            <p className="text-center font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">{saveError}</p>
          )}
          {!canSave && !saveError && (
            <p className="text-center font-mono text-[11px] text-black/65">
              Completa nombre, géneros, biografía, estado y contacto para poder guardar.
            </p>
          )}
        </div>
    </PromoterPage>
  )
}
