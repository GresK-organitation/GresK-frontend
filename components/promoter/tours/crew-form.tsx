"use client"

import { useState } from "react"
import { createCrewMember, deactivateCrewMember, updateCrewMember } from "@/lib/api/logistics"
import type { DocumentType } from "@/lib/api/types/artist"
import type { CrewMemberResponse } from "@/lib/api/types/logistics"
import { useSubmit } from "@/hooks/use-submit"
import { DOCUMENT_LABELS } from "@/lib/promoter/documents"
import { Drawer, Field, FIELD, TEXT_BTN } from "@/components/promoter/show/expenses/parts"
import { CHECKBOX, FormFooter, orNull } from "./parts"

/** Alta o cambio de alguien del equipo. Los documentos se añaden o renuevan de uno en uno, y solo con la persona ya creada. */
export function CrewForm({ person, onClose, onSaved }: { person: CrewMemberResponse | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(person?.name ?? "")
  const [role, setRole] = useState(person?.defaultRole ?? "")
  const [phone, setPhone] = useState(person?.contactPhone ?? "")
  const [email, setEmail] = useState(person?.contactEmail ?? "")
  const [withDocument, setWithDocument] = useState(false)
  const [doc, setDoc] = useState({ type: "NATIONAL_ID" as DocumentType, documentNumber: "", issuingCountry: "España", expiryDate: "" })
  const { busy, error, submit } = useSubmit()

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const payload = { name: name.trim(), defaultRole: role.trim(), contactPhone: orNull(phone), contactEmail: orNull(email) }
    const documents = withDocument
      ? [{ type: doc.type, documentNumber: doc.documentNumber.trim(), issuingCountry: doc.issuingCountry.trim(), expiryDate: doc.expiryDate || null }]
      : []
    if (await submit(() => (person ? updateCrewMember(person.id, { ...payload, documents }) : createCrewMember(payload)), "No se pudo guardar")) onSaved()
  }

  async function deactivate() {
    if (!person || !window.confirm(`¿Dar de baja a ${person.name}? Sigue en las giras en las que ya está, pero no se podrá añadir a otras ni volver a dar de alta.`)) return
    if (await submit(() => deactivateCrewMember(person.id), "No se pudo dar de baja")) onSaved()
  }

  return (
    <Drawer title={person?.name ?? "Nueva persona"} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Nombre"><input required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={FIELD} /></Field>
        <Field label="Puesto" hint="Tour manager, técnica de sonido, conductor…"><input required maxLength={100} value={role} onChange={(e) => setRole(e.target.value)} className={FIELD} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Teléfono (opcional)"><input type="tel" maxLength={50} value={phone} onChange={(e) => setPhone(e.target.value)} className={FIELD} /></Field>
          <Field label="Email (opcional)"><input type="email" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} className={FIELD} /></Field>
        </div>

        {person && (
          <fieldset className="space-y-3">
            <legend className="mb-1 text-sm font-bold text-black">Documentos para viajar</legend>
            <label className="flex items-center gap-3 text-sm text-black">
              <input type="checkbox" checked={withDocument} onChange={(e) => setWithDocument(e.target.checked)} className={CHECKBOX} />
              Añadir o renovar un documento
            </label>
            {withDocument && (
              <div className="grid gap-4 border border-black bg-white p-3 sm:grid-cols-2">
                <Field label="Documento">
                  <select value={doc.type} onChange={(e) => setDoc({ ...doc, type: e.target.value as DocumentType })} className={FIELD}>
                    {Object.entries(DOCUMENT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </Field>
                <Field label="Número"><input required maxLength={100} autoComplete="off" value={doc.documentNumber} onChange={(e) => setDoc({ ...doc, documentNumber: e.target.value })} className={FIELD} /></Field>
                <Field label="País que lo emite"><input required maxLength={100} value={doc.issuingCountry} onChange={(e) => setDoc({ ...doc, issuingCountry: e.target.value })} className={FIELD} /></Field>
                <Field label="Caduca (opcional)"><input type="date" value={doc.expiryDate} onChange={(e) => setDoc({ ...doc, expiryDate: e.target.value })} className={FIELD} /></Field>
                {person.documents.some((d) => d.type === doc.type) && <p className="text-sm text-black/70 sm:col-span-2">Sustituye al que ya tiene de este tipo.</p>}
              </div>
            )}
          </fieldset>
        )}

        <FormFooter busy={busy} error={error} label={person ? "Guardar" : "Añadir a mi equipo"} onCancel={onClose} />
        {person?.active && <button type="button" onClick={deactivate} disabled={busy} className={TEXT_BTN}>Dar de baja</button>}
      </form>
    </Drawer>
  )
}
