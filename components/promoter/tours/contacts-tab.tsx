"use client"

import { useState } from "react"
import { updateTourReferenceData } from "@/lib/api/logistics"
import type { EmergencyContact, PoiCategory, PointOfInterest, TourReferenceData, TourResponse } from "@/lib/api/types/logistics"
import { useSubmit } from "@/hooks/use-submit"
import { POI_LABELS } from "@/lib/promoter/tours"
import { EDITORIAL_BTN, EDITORIAL_CARD } from "@/components/ui/editorial"
import { Drawer, Field, FIELD, TEXT_BTN } from "@/components/promoter/show/expenses/parts"
import { FormFooter, orNull, TabHead } from "./parts"

type Open = { kind: "contact" | "place"; index: number | null }

/** `item` en su sitio; sin sitio, al final; `null` lo quita. */
function replaced<T>(list: T[], index: number | null, item: T | null): T[] {
  if (index === null) return item ? [...list, item] : list
  return list.flatMap((current, i) => (i === index ? (item ? [item] : []) : [current]))
}

/** A quién llamar y qué hay cerca. Sale al final del libro de gira. */
export function ContactsTab({ tour, onChanged }: { tour: TourResponse; onChanged: () => void }) {
  const [open, setOpen] = useState<Open | null>(null)
  const { emergencyContacts, pointsOfInterest } = tour
  const { busy, error, setError, submit } = useSubmit()
  const show = (next: Open | null) => { setError(null); setOpen(next) }

  async function save(change: Partial<TourReferenceData>) {
    if (await submit(() => updateTourReferenceData(tour.id, { emergencyContacts, pointsOfInterest, ...change }), "No se pudo guardar")) {
      setOpen(null)
      onChanged()
    }
  }
  const form = { busy, error, onClose: () => show(null) }

  return (
    <section className="space-y-10">
      <div>
        <TabHead title="Contactos de emergencia" description="A quién se llama si algo falla en el camino.">
          <button type="button" onClick={() => show({ kind: "contact", index: null })} className={EDITORIAL_BTN}>+ Añadir contacto</button>
        </TabHead>
        <Items empty="Todavía no hay contactos." items={emergencyContacts.map((c) => ({
          title: c.name, detail: c.role, notes: c.notes,
          extra: <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="font-semibold text-black underline underline-offset-4">{c.phone}</a>,
        }))} onOpen={(index) => show({ kind: "contact", index })} />
      </div>
      <div>
        <TabHead title="Sitios útiles" description="Restaurantes concertados, farmacias, hospitales o lavanderías cerca de cada parada.">
          <button type="button" onClick={() => show({ kind: "place", index: null })} className={EDITORIAL_BTN}>+ Añadir sitio</button>
        </TabHead>
        <Items empty="Todavía no hay sitios." items={pointsOfInterest.map((p) => ({
          title: p.name, detail: [POI_LABELS[p.category], p.address].filter(Boolean).join(" · "), notes: p.notes,
        }))} onOpen={(index) => show({ kind: "place", index })} />
      </div>

      {open?.kind === "contact" && (
        <ContactForm {...form} contact={open.index === null ? null : emergencyContacts[open.index]}
          onSave={(contact) => save({ emergencyContacts: replaced(emergencyContacts, open.index, contact) })} />
      )}
      {open?.kind === "place" && (
        <PlaceForm {...form} place={open.index === null ? null : pointsOfInterest[open.index]}
          onSave={(place) => save({ pointsOfInterest: replaced(pointsOfInterest, open.index, place) })} />
      )}
    </section>
  )
}

function Items({ items, empty, onOpen }: {
  items: { title: string; detail: string | null; notes: string | null; extra?: React.ReactNode }[]
  empty: string
  onOpen: (index: number) => void
}) {
  if (items.length === 0) return <p className={`p-4 text-sm text-black/80 ${EDITORIAL_CARD}`}>{empty}</p>
  return (
    <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
      {items.map((item, i) => (
        <li key={i} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
          <div className="min-w-0">
            <p className="font-bold text-black">{item.title}</p>
            {item.detail && <p className="text-black/70">{item.detail}</p>}
            {item.extra}
            {item.notes && <p className="whitespace-pre-line text-black/70">{item.notes}</p>}
          </div>
          <button type="button" onClick={() => onOpen(i)} aria-label={`Abrir ${item.title}`} className={EDITORIAL_BTN}>Abrir</button>
        </li>
      ))}
    </ul>
  )
}

interface FormProps<T> {
  busy: boolean
  error: string | null
  onClose: () => void
  /** `null` lo quita. */
  onSave: (item: T | null) => void
}

function ContactForm({ contact, busy, error, onClose, onSave }: FormProps<EmergencyContact> & { contact: EmergencyContact | null }) {
  const [name, setName] = useState(contact?.name ?? "")
  const [role, setRole] = useState(contact?.role ?? "")
  const [phone, setPhone] = useState(contact?.phone ?? "")
  const [notes, setNotes] = useState(contact?.notes ?? "")
  return (
    <Drawer title={contact ? "Contacto" : "Nuevo contacto"} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave({ name: name.trim(), role: orNull(role), phone: phone.trim(), notes: orNull(notes) }) }} className="space-y-4">
        <Field label="Nombre"><input required maxLength={255} value={name} onChange={(e) => setName(e.target.value)} className={FIELD} /></Field>
        <Field label="Quién es (opcional)" hint="Seguro, sala, tour manager…"><input maxLength={100} value={role} onChange={(e) => setRole(e.target.value)} className={FIELD} /></Field>
        <Field label="Teléfono"><input required type="tel" maxLength={50} value={phone} onChange={(e) => setPhone(e.target.value)} className={FIELD} /></Field>
        <Field label="Notas (opcional)"><textarea rows={2} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} className={FIELD} /></Field>
        <FormFooter busy={busy} error={error} label={contact ? "Guardar" : "Añadir contacto"} onCancel={onClose} />
        {contact && <button type="button" disabled={busy} onClick={() => onSave(null)} className={TEXT_BTN}>Quitar contacto</button>}
      </form>
    </Drawer>
  )
}

function PlaceForm({ place, busy, error, onClose, onSave }: FormProps<PointOfInterest> & { place: PointOfInterest | null }) {
  const [name, setName] = useState(place?.name ?? "")
  const [category, setCategory] = useState<PoiCategory>(place?.category ?? "RESTAURANT")
  const [address, setAddress] = useState(place?.address ?? "")
  const [notes, setNotes] = useState(place?.notes ?? "")

  function save(e: React.FormEvent) {
    e.preventDefault()
    // Las coordenadas son de la dirección que había: si cambia, dejan de valer.
    const moved = orNull(address) !== (place?.address ?? null)
    onSave({
      name: name.trim(), category, address: orNull(address), notes: orNull(notes),
      latitude: moved ? null : place?.latitude ?? null, longitude: moved ? null : place?.longitude ?? null,
    })
  }

  return (
    <Drawer title={place ? "Sitio" : "Nuevo sitio"} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Nombre"><input required maxLength={255} value={name} onChange={(e) => setName(e.target.value)} className={FIELD} /></Field>
        <Field label="Qué es">
          <select value={category} onChange={(e) => setCategory(e.target.value as PoiCategory)} className={FIELD}>
            {Object.entries(POI_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="Dirección (opcional)"><input maxLength={255} value={address} onChange={(e) => setAddress(e.target.value)} className={FIELD} /></Field>
        <Field label="Notas (opcional)"><textarea rows={2} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} className={FIELD} /></Field>
        <FormFooter busy={busy} error={error} label={place ? "Guardar" : "Añadir sitio"} onCancel={onClose} />
        {place && <button type="button" disabled={busy} onClick={() => onSave(null)} className={TEXT_BTN}>Quitar sitio</button>}
      </form>
    </Drawer>
  )
}
