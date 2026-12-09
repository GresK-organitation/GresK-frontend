"use client"

import { useEffect, useState } from "react"
import { Plus, Mail, Phone, Star, Pencil, UserMinus, ChevronDown, Loader2 } from "lucide-react"
import {
  type RosterMemberResponse,
  type RosterMemberPayload,
  type RosterRole,
  getRosterMembers,
  addRosterMember,
  updateRosterMember,
  deactivateRosterMember,
} from "@/lib/api/roster"
import { ApiException } from "@/lib/api/client"

const ROLE_LABELS: Record<RosterRole, string> = {
  BOOKING_AGENT: "Booking",
  MANAGEMENT: "Management",
  TOUR_MANAGER: "Tour manager",
  PR: "PR",
  LEGAL: "Legal",
  OTHER: "Otro",
}

const EMPTY_FORM: RosterMemberPayload = {
  name: "",
  role: "BOOKING_AGENT",
  phone: "",
  email: "",
  billingLegalName: "",
  billingTaxId: "",
  billingAddress: "",
  billingIban: "",
  primary: false,
}

export function ArtistRosterPanel({ artistId }: { artistId: string }) {
  const [members, setMembers] = useState<RosterMemberResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<RosterMemberResponse | null>(null)
  const [showInactive, setShowInactive] = useState(false)

  function load() {
    setLoading(true)
    setError(null)
    getRosterMembers(artistId)
      .then(setMembers)
      .catch((e) => setError(e instanceof ApiException ? e.message : "No se pudo cargar el roster"))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [artistId])

  const visible = members.filter((m) => showInactive || m.active)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          Roster de representación
        </p>
        <button
          onClick={() => { setEditing(null); setShowForm((v) => !v) }}
          className="flex items-center gap-1.5 border border-black bg-black px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
        >
          <Plus className="h-3 w-3" />
          Añadir contacto
        </button>
      </div>

      {(showForm || editing) && (
        <RosterMemberForm
          artistId={artistId}
          initial={editing}
          onDone={() => { setShowForm(false); setEditing(null); load() }}
          onCancel={() => { setShowForm(false); setEditing(null) }}
        />
      )}

      {loading && (
        <div className="flex items-center gap-2 border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">
          <Loader2 className="h-4 w-4 animate-spin" />
          Cargando roster…
        </div>
      )}

      {!loading && error && (
        <div className="border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">{error}</div>
      )}

      {!loading && !error && (
        <>
          {members.some((m) => !m.active) && (
            <button
              onClick={() => setShowInactive((v) => !v)}
              className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-[#FF3B00]"
            >
              {showInactive ? "Ocultar" : "Mostrar"} contactos desactivados
            </button>
          )}

          {visible.length === 0 ? (
            <div className="border border-dashed border-black/40 bg-white p-6 text-center font-mono text-xs uppercase tracking-widest text-black/65">
              Sin contactos en el roster todavía.
            </div>
          ) : (
            <div className="space-y-3">
              {visible.map((m) => (
                <RosterMemberRow
                  key={m.id}
                  member={m}
                  onEdit={() => { setEditing(m); setShowForm(false) }}
                  onDeactivated={load}
                  artistId={artistId}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function RosterMemberRow({
  member,
  onEdit,
  onDeactivated,
  artistId,
}: {
  member: RosterMemberResponse
  onEdit: () => void
  onDeactivated: () => void
  artistId: string
}) {
  const [showBilling, setShowBilling] = useState(false)
  const [busy, setBusy] = useState(false)
  const hasBilling = member.billingLegalName || member.billingTaxId || member.billingAddress || member.billingIban

  async function handleDeactivate() {
    setBusy(true)
    try {
      await deactivateRosterMember(artistId, member.id)
      onDeactivated()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`border border-black bg-white p-4 ${!member.active ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/70">
              {ROLE_LABELS[member.role]}
            </span>
            {member.primary && (
              <span className="flex items-center gap-1 border border-black bg-black px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-white">
                <Star className="h-2.5 w-2.5 fill-white" />
                Principal
              </span>
            )}
            {!member.active && (
              <span className="border border-black/20 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                Desactivado
              </span>
            )}
          </div>
          <h4 className="mt-1.5 font-sans font-sans text-sm font-black text-black">{member.name}</h4>
          <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-widest text-black/60">
            {member.phone && (
              <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{member.phone}</span>
            )}
            {member.email && (
              <a href={`mailto:${member.email}`} className="flex items-center gap-1 hover:text-black hover:underline">
                <Mail className="h-3 w-3" />{member.email}
              </a>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={onEdit}
            className="flex h-8 w-8 items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
            title="Editar"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          {member.active && (
            <button
              onClick={handleDeactivate}
              disabled={busy}
              className="flex h-8 w-8 items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white disabled:opacity-40"
              title="Desactivar"
            >
              <UserMinus className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {hasBilling && (
        <div className="mt-2">
          <button
            onClick={() => setShowBilling((v) => !v)}
            className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-[#FF3B00]"
          >
            Ver facturación
            <ChevronDown className={`h-3 w-3 transition-transform ${showBilling ? "rotate-180" : ""}`} />
          </button>
          {showBilling && (
            <dl className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[11px] text-black/70">
              {member.billingLegalName && (<><dt className="text-black/60">Razón social</dt><dd>{member.billingLegalName}</dd></>)}
              {member.billingTaxId && (<><dt className="text-black/60">NIF/CIF</dt><dd>{member.billingTaxId}</dd></>)}
              {member.billingAddress && (<><dt className="text-black/60">Dirección</dt><dd>{member.billingAddress}</dd></>)}
              {member.billingIban && (<><dt className="text-black/60">IBAN</dt><dd>{member.billingIban}</dd></>)}
            </dl>
          )}
        </div>
      )}
    </div>
  )
}

function RosterMemberForm({
  artistId,
  initial,
  onDone,
  onCancel,
}: {
  artistId: string
  initial: RosterMemberResponse | null
  onDone: () => void
  onCancel: () => void
}) {
  const [form, setForm] = useState<RosterMemberPayload>(
    initial
      ? {
          name: initial.name,
          role: initial.role,
          phone: initial.phone ?? "",
          email: initial.email ?? "",
          billingLegalName: initial.billingLegalName ?? "",
          billingTaxId: initial.billingTaxId ?? "",
          billingAddress: initial.billingAddress ?? "",
          billingIban: initial.billingIban ?? "",
          primary: initial.primary,
        }
      : EMPTY_FORM,
  )
  const [showBilling, setShowBilling] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function update<K extends keyof RosterMemberPayload>(k: K, v: RosterMemberPayload[K]) {
    setForm((f) => ({ ...f, [k]: v }))
  }

  async function handleSubmit() {
    if (!form.name.trim() || !form.phone.trim()) return
    setSaving(true)
    setError(null)
    const payload: RosterMemberPayload = {
      ...form,
      email: form.email || undefined,
      billingLegalName: form.billingLegalName || undefined,
      billingTaxId: form.billingTaxId || undefined,
      billingAddress: form.billingAddress || undefined,
      billingIban: form.billingIban || undefined,
    }
    try {
      if (initial) {
        await updateRosterMember(artistId, initial.id, { ...payload, active: initial.active })
      } else {
        await addRosterMember(artistId, payload)
      }
      onDone()
    } catch (e) {
      setError(e instanceof ApiException ? e.message : "Error al guardar el contacto")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3 border border-black bg-white p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nombre">
          <input
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
          />
        </Field>
        <Field label="Rol">
          <select
            value={form.role}
            onChange={(e) => update("role", e.target.value as RosterRole)}
            className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
          >
            {(Object.keys(ROLE_LABELS) as RosterRole[]).map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>
        </Field>
        <Field label="Teléfono">
          <input
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
            placeholder="+34600000000"
            className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
          />
        </Field>
        <Field label="Email (opcional)">
          <input
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
          />
        </Field>
      </div>

      <label className="flex items-center gap-2 font-mono text-xs font-bold text-black">
        <input
          type="checkbox"
          checked={form.primary}
          onChange={(e) => update("primary", e.target.checked)}
          className="h-4 w-4 accent-black"
        />
        Contacto principal
      </label>

      <button
        onClick={() => setShowBilling((v) => !v)}
        className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-[#FF3B00]"
      >
        Datos de facturación (opcional)
        <ChevronDown className={`h-3 w-3 transition-transform ${showBilling ? "rotate-180" : ""}`} />
      </button>
      {showBilling && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Razón social">
            <input value={form.billingLegalName} onChange={(e) => update("billingLegalName", e.target.value)} className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]" />
          </Field>
          <Field label="NIF/CIF">
            <input value={form.billingTaxId} onChange={(e) => update("billingTaxId", e.target.value)} className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]" />
          </Field>
          <Field label="Dirección">
            <input value={form.billingAddress} onChange={(e) => update("billingAddress", e.target.value)} className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]" />
          </Field>
          <Field label="IBAN">
            <input value={form.billingIban} onChange={(e) => update("billingIban", e.target.value)} className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]" />
          </Field>
        </div>
      )}

      {error && <p className="font-mono text-xs font-bold text-black/70">{error}</p>}

      <div className="flex items-center justify-end gap-2">
        <button
          onClick={onCancel}
          className="border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
        >
          Cancelar
        </button>
        <button
          onClick={handleSubmit}
          disabled={!form.name.trim() || !form.phone.trim() || saving}
          className="border border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
        >
          {saving ? "Guardando…" : initial ? "Guardar cambios" : "Añadir"}
        </button>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">{label}</label>
      {children}
    </div>
  )
}
