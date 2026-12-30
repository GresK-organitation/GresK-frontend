"use client"

import { useState } from "react"
import type { NeedType, RoomType, TravelPartyMember, TravelRole } from "@/lib/api/types/logistics"
import { useSubmit } from "@/hooks/use-submit"
import { removeMember, saveMember } from "@/lib/promoter/tour-plan"
import { NEED_LABELS, ROLE_LABELS, ROOMS } from "@/lib/promoter/tours"
import { EDITORIAL_BTN } from "@/components/ui/editorial"
import { Drawer, Field, FIELD, TEXT_BTN } from "@/components/promoter/show/expenses/parts"
import { CHECKBOX, FormFooter } from "./parts"

/** Una persona del grupo: su papel, lo que necesita y cómo prefiere dormir. */
export function MemberForm({ tourId, member, members, onClose, onSaved }: {
  tourId: string
  member: TravelPartyMember
  members: TravelPartyMember[]
  onClose: () => void
  onSaved: () => void
}) {
  const [draft, setDraft] = useState(member)
  const { busy, error, submit } = useSubmit()
  const change = (patch: Partial<TravelPartyMember>) => setDraft((prev) => ({ ...prev, ...patch }))
  const preference = draft.roomingPreference
  const prefer = (patch: Partial<typeof preference>) => change({ roomingPreference: { ...preference, ...patch } })
  const others = members.filter((m) => m.id !== member.id)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (await submit(() => saveMember(tourId, draft), "No se pudo guardar")) onSaved()
  }

  async function remove() {
    if (!window.confirm(`¿Quitar a ${member.displayName} de la gira? También sale de sus viajes y de su habitación, y se borran sus necesidades.`)) return
    if (await submit(() => removeMember(tourId, member.id), "No se pudo quitar de la gira")) onSaved()
  }

  return (
    <Drawer title={member.displayName} onClose={onClose}>
      <form onSubmit={save} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre en el libro">
            <input required maxLength={255} value={draft.displayName} onChange={(e) => change({ displayName: e.target.value })} className={FIELD} />
          </Field>
          <Field label="Papel">
            <select value={draft.role} onChange={(e) => change({ role: e.target.value as TravelRole })} className={FIELD}>
              {Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
        </div>

        <div>
          <label className="flex items-center gap-3 text-sm font-semibold text-black">
            <input type="checkbox" checked={draft.active} onChange={(e) => change({ active: e.target.checked })} className={CHECKBOX} />
            Viaja en esta gira
          </label>
          {member.active && !draft.active && <p className="mt-1 text-sm text-black/70">Al guardar sale de sus viajes y de su habitación.</p>}
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-bold text-black">Necesidades</legend>
          <p className="border border-black bg-white p-3 text-sm text-black/80">
            <strong>Pueden ser datos de salud.</strong> Apunta solo lo imprescindible y con permiso de la persona. No salen en el libro de gira ni en el reparto del hotel.
          </p>
          {draft.needs.map((need, i) => {
            const edit = (patch: Partial<typeof need>) => change({ needs: draft.needs.map((n, j) => (j === i ? { ...n, ...patch } : n)) })
            return (
              <div key={i} className="grid grid-cols-[8.5rem_1fr] items-center gap-2">
                <select aria-label={`Tipo de la necesidad ${i + 1}`} value={need.type} onChange={(e) => edit({ type: e.target.value as NeedType })} className={FIELD}>
                  {Object.entries(NEED_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <input aria-label={`Necesidad ${i + 1}`} required maxLength={2000} value={need.description} onChange={(e) => edit({ description: e.target.value })} className={FIELD} />
                <button type="button" onClick={() => change({ needs: draft.needs.filter((_, j) => j !== i) })} className={`col-span-2 ${TEXT_BTN}`}>
                  Quitar necesidad {i + 1}
                </button>
              </div>
            )
          })}
          <button type="button" onClick={() => change({ needs: [...draft.needs, { type: "DIETARY", description: "" }] })} className={EDITORIAL_BTN}>+ Añadir necesidad</button>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-2 text-sm font-bold text-black">Para dormir</legend>
          <Field label="Habitación que prefiere">
            <select value={preference.preferredRoomType ?? ""} onChange={(e) => prefer({ preferredRoomType: (e.target.value || null) as RoomType | null })} className={FIELD}>
              <option value="">Le da igual</option>
              {Object.entries(ROOMS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <Field label="Quiere compartir con" hint="Solo cuenta si la otra persona también le elige.">
            <select value={preference.preferredRoommateId ?? ""} onChange={(e) => prefer({ preferredRoommateId: e.target.value || null })} className={FIELD}>
              <option value="">Nadie en especial</option>
              {others.map((m) => <option key={m.id} value={m.id}>{m.displayName}</option>)}
            </select>
          </Field>
          {others.length > 0 && (
            <div role="group" aria-label="No quiere compartir con">
              <span className="mb-1 block text-sm font-semibold text-black">No quiere compartir con</span>
              <ul className="divide-y divide-black/15 border border-black bg-white">
                {others.map((m) => (
                  <li key={m.id}>
                    <label className="flex items-center gap-3 px-3 py-2 text-sm text-black">
                      <input
                        type="checkbox"
                        checked={preference.doNotShareWith.includes(m.id)}
                        onChange={(e) => prefer({ doNotShareWith: e.target.checked ? [...preference.doNotShareWith, m.id] : preference.doNotShareWith.filter((id) => id !== m.id) })}
                        className={CHECKBOX}
                      />
                      {m.displayName}
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </fieldset>

        <FormFooter busy={busy} error={error} label="Guardar" onCancel={onClose} />
        <button type="button" onClick={remove} disabled={busy} className={TEXT_BTN}>Quitar de la gira</button>
      </form>
    </Drawer>
  )
}
