"use client"

import { useState } from "react"
import { EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"
import { saveCompanyProfile } from "@/lib/api/contract"
import type { ContractParty } from "@/lib/api/types/contract"
import { errorMessage, toast } from "@/lib/toast"
import { PartyFields } from "./fields"

/** Datos de la promotora como parte contratante: se guardan una vez y rellenan la Parte A. */
export function CompanyForm({ initial, onSaved }: { initial: ContractParty; onSaved: (p: ContractParty) => void }) {
  const [party, setParty] = useState(initial)
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    try {
      onSaved(await saveCompanyProfile(party))
      toast.success("Datos de tu empresa guardados")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudieron guardar los datos de tu empresa"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3">
      <PartyFields party={party} onChange={setParty} />
      <button type="button" onClick={save} disabled={saving || !party.name} className={EDITORIAL_BTN_INVERSE}>
        Guardar mis datos
      </button>
    </div>
  )
}
