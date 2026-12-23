"use client"

import { useEffect, useState } from "react"
import { Plus, IdCard, ChevronDown, Loader2 } from "lucide-react"
import {
  type BandMemberResponse,
  type DocumentType,
  getBandMembers,
  addBandMember,
  updateBandMemberDocument,
} from "@/lib/api/band-members"
import { ApiException } from "@/lib/api/client"
import { editorialStatusBadge } from "@/components/ui/editorial"

const DOCUMENT_LABELS: Record<DocumentType, string> = {
  NATIONAL_ID: "DNI",
  PASSPORT: "Pasaporte",
  WORK_VISA: "Visado de trabajo",
  RESIDENCE_PERMIT: "Permiso de residencia",
}

function daysUntil(dateIso: string): number {
  const diff = new Date(dateIso).getTime() - Date.now()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

function expirySeverity(dateIso: string): "success" | "warning" | "error" {
  const days = daysUntil(dateIso)
  if (days < 0) return "error"
  if (days <= 90) return "warning"
  return "success"
}

export function ArtistBandMembersPanel({ artistId }: { artistId: string }) {
  const [members, setMembers] = useState<BandMemberResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showAdd, setShowAdd] = useState(false)

  function load() {
    setLoading(true)
    setError(null)
    getBandMembers(artistId)
      .then(setMembers)
      .catch((e) => setError(e instanceof ApiException ? e.message : "No se pudo cargar la banda"))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [artistId])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          Miembros de banda
        </p>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="flex items-center gap-1.5 border border-black bg-black px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
        >
          <Plus className="h-3 w-3" />
          Añadir miembro
        </button>
      </div>

      {showAdd && (
        <AddMemberForm
          artistId={artistId}
          onDone={() => { setShowAdd(false); load() }}
          onCancel={() => setShowAdd(false)}
        />
      )}

      {loading && (
        <div className="flex items-center gap-2 border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">
          <Loader2 className="h-4 w-4 animate-spin" />
          Cargando miembros…
        </div>
      )}

      {!loading && error && (
        <div className="border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">{error}</div>
      )}

      {!loading && !error && members.length === 0 && (
        <div className="border border-dashed border-black/40 bg-white p-6 text-center font-mono text-xs uppercase tracking-widest text-black/65">
          Sin miembros de banda registrados todavía.
        </div>
      )}

      {!loading && !error && members.length > 0 && (
        <div className="space-y-3">
          {members.map((m) => (
            <BandMemberRow key={m.id} artistId={artistId} member={m} onChanged={load} />
          ))}
        </div>
      )}
    </div>
  )
}

function AddMemberForm({
  artistId,
  onDone,
  onCancel,
}: {
  artistId: string
  onDone: () => void
  onCancel: () => void
}) {
  const [name, setName] = useState("")
  const [role, setRole] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    if (!name.trim()) return
    setSaving(true)
    setError(null)
    try {
      await addBandMember(artistId, { name: name.trim(), roleInBand: role.trim() || undefined })
      onDone()
    } catch (e) {
      setError(e instanceof ApiException ? e.message : "Error al añadir el miembro")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3 border border-black bg-white p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Nombre</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
          />
        </div>
        <div>
          <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Instrumento / rol (opcional)</label>
          <input
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
          />
        </div>
      </div>
      {error && <p className="font-mono text-xs font-bold text-black/70">{error}</p>}
      <div className="flex items-center justify-end gap-2">
        <button onClick={onCancel} className="border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white">
          Cancelar
        </button>
        <button
          onClick={handleSubmit}
          disabled={!name.trim() || saving}
          className="border border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
        >
          {saving ? "Guardando…" : "Añadir"}
        </button>
      </div>
    </div>
  )
}

function BandMemberRow({
  artistId,
  member,
  onChanged,
}: {
  artistId: string
  member: BandMemberResponse
  onChanged: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [showDocForm, setShowDocForm] = useState(false)

  return (
    <div className="border border-black bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="font-sans text-sm font-black text-black">{member.name}</h4>
          {member.roleInBand && <p className="font-mono text-[11px] text-black/60">{member.roleInBand}</p>}
        </div>
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-[#FF3B00]"
        >
          {member.documents.length} documento{member.documents.length === 1 ? "" : "s"}
          <ChevronDown className={`h-3 w-3 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-2 border-t border-black/20 pt-3">
          {member.documents.length === 0 ? (
            <p className="font-mono text-[11px] text-black/65">Sin documentación registrada.</p>
          ) : (
            member.documents.map((doc) => {
              const sev = doc.expiryDate ? expirySeverity(doc.expiryDate) : "success"
              const days = doc.expiryDate ? daysUntil(doc.expiryDate) : null
              return (
                <div key={doc.documentType} className="flex flex-wrap items-center justify-between gap-2 border border-black/20 bg-[#F4F1EA] px-3 py-2">
                  <div className="flex items-center gap-2 font-mono text-xs text-black">
                    <IdCard className="h-3.5 w-3.5 text-black/60" />
                    <span className="font-bold">{DOCUMENT_LABELS[doc.documentType]}</span>
                    <span className="text-black/60">{doc.documentNumber} · {doc.issuingCountry}</span>
                  </div>
                  <span className={`${editorialStatusBadge(sev)}`}>
                    {days === null ? "No caduca" : days < 0 ? "Caducado" : `Caduca en ${days} días`}
                  </span>
                </div>
              )
            })
          )}

          {showDocForm ? (
            <DocumentForm
              artistId={artistId}
              bandMemberId={member.id}
              onDone={() => { setShowDocForm(false); onChanged() }}
              onCancel={() => setShowDocForm(false)}
            />
          ) : (
            <button
              onClick={() => setShowDocForm(true)}
              className="flex items-center gap-1.5 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
            >
              <Plus className="h-3 w-3" />
              Añadir / renovar documento
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function DocumentForm({
  artistId,
  bandMemberId,
  onDone,
  onCancel,
}: {
  artistId: string
  bandMemberId: string
  onDone: () => void
  onCancel: () => void
}) {
  const [documentType, setDocumentType] = useState<DocumentType>("NATIONAL_ID")
  const [documentNumber, setDocumentNumber] = useState("")
  const [issuingCountry, setIssuingCountry] = useState("")
  const [expiryDate, setExpiryDate] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    if (!documentNumber.trim() || !issuingCountry.trim() || !expiryDate) return
    setSaving(true)
    setError(null)
    try {
      await updateBandMemberDocument(artistId, bandMemberId, {
        documentType,
        documentNumber: documentNumber.trim(),
        issuingCountry: issuingCountry.trim(),
        expiryDate,
      })
      onDone()
    } catch (e) {
      setError(e instanceof ApiException ? e.message : "Error al guardar el documento")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3 border border-black/30 bg-[#F4F1EA] p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <label className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/60">Tipo</label>
          <select
            value={documentType}
            onChange={(e) => setDocumentType(e.target.value as DocumentType)}
            className="mt-1 w-full border border-black bg-white px-2 py-1.5 font-mono text-xs text-black outline-none focus:bg-[#F4F1EA]"
          >
            {(Object.keys(DOCUMENT_LABELS) as DocumentType[]).map((t) => (
              <option key={t} value={t}>{DOCUMENT_LABELS[t]}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/60">Número</label>
          <input
            value={documentNumber}
            onChange={(e) => setDocumentNumber(e.target.value)}
            className="mt-1 w-full border border-black bg-white px-2 py-1.5 font-mono text-xs text-black outline-none focus:bg-[#F4F1EA]"
          />
        </div>
        <div>
          <label className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/60">País emisor</label>
          <input
            value={issuingCountry}
            onChange={(e) => setIssuingCountry(e.target.value)}
            className="mt-1 w-full border border-black bg-white px-2 py-1.5 font-mono text-xs text-black outline-none focus:bg-[#F4F1EA]"
          />
        </div>
        <div>
          <label className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/60">Caducidad</label>
          <input
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="mt-1 w-full border border-black bg-white px-2 py-1.5 font-mono text-xs text-black outline-none focus:bg-[#F4F1EA]"
          />
        </div>
      </div>
      {error && <p className="font-mono text-xs font-bold text-black/70">{error}</p>}
      <div className="flex items-center justify-end gap-2">
        <button onClick={onCancel} className="border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white">
          Cancelar
        </button>
        <button
          onClick={handleSubmit}
          disabled={!documentNumber.trim() || !issuingCountry.trim() || !expiryDate || saving}
          className="border border-black bg-black px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
        >
          {saving ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </div>
  )
}
