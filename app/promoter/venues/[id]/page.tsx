"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  Building2,
  MapPin,
  Users,
  Plus,
  Clock,
  Volume2,
  ShieldCheck,
  FileText,
  Truck,
  CalendarClock,
} from "lucide-react"
import {
  getVenue,
  addCapacityConfiguration,
  updateCurfew,
  updateEvacuationPlan,
  updateLicense,
  updateLoadingDock,
  verifyVenue,
  type VenueResponse,
  type CapacityLayout,
  type LicenseType,
} from "@/lib/api/venues"
import { loadFailed } from "@/lib/toast"
import { getVenueGantt, type BookingStatus, type VenueGanttRow } from "@/lib/api/bookings"
import {
  EDITORIAL_CARD,
  EditorialBackLink,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
  editorialStatusBadge,
} from "@/components/ui/editorial"
import { CreateHoldModal } from "@/components/promoter/create-hold-modal"
import { VenueVerificationBadge } from "@/components/promoter/venue-verification-badge"
import { useAuth } from "@/lib/auth-context"

const DAYS: { label: string; value: string }[] = [
  { label: "Lun", value: "MONDAY" },
  { label: "Mar", value: "TUESDAY" },
  { label: "Mié", value: "WEDNESDAY" },
  { label: "Jue", value: "THURSDAY" },
  { label: "Vie", value: "FRIDAY" },
  { label: "Sáb", value: "SATURDAY" },
  { label: "Dom", value: "SUNDAY" },
]

const LAYOUTS: { label: string; value: CapacityLayout }[] = [
  { label: "De pie", value: "STANDING" },
  { label: "Sentado", value: "SEATED" },
  { label: "Mixto", value: "MIXED" },
]

const LICENSE_TYPES: { label: string; value: LicenseType }[] = [
  { label: "Espectáculo público", value: "SPECTACLE_PUBLIC" },
  { label: "Permiso de ruido", value: "NOISE_PERMIT" },
  { label: "Venta de alcohol", value: "ALCOHOL_SERVICE" },
  { label: "Seguridad contra incendios", value: "FIRE_SAFETY" },
  { label: "Otra", value: "OTHER" },
]

export default function VenueDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { role, accountId } = useAuth()
  const isAdmin = role === "admin"
  const [venue, setVenue] = useState<VenueResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [verifying, setVerifying] = useState(false)
  const [verifyError, setVerifyError] = useState<string | null>(null)

  useEffect(() => {
    getVenue(id).then(setVenue).catch(console.error).finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <PromoterPage>
        <SkeletonBlock className="mb-8 h-28" />
        <SkeletonBlock className="h-64" />
      </PromoterPage>
    )
  }

  if (!venue) {
    return (
      <PromoterPage>
        <EditorialBackLink href="/promoter/venues" label="RECINTOS" />
        <EmptyBlock title="Recinto no encontrado." />
      </PromoterPage>
    )
  }

  // La ficha técnica la mantiene Gresk; la promotora que propuso el recinto solo la completa mientras está pendiente.
  const pending = venue.verificationStatus === "PENDING_VERIFICATION"
  const canEditSheet = isAdmin || (pending && !!accountId && venue.createdByPromoterId === accountId)

  async function handleVerify() {
    setVerifying(true)
    setVerifyError(null)
    try {
      setVenue(await verifyVenue(venue!.id))
    } catch (e) {
      setVerifyError(e instanceof Error ? e.message : "Error al verificar el recinto")
    } finally {
      setVerifying(false)
    }
  }

  return (
    <PromoterPage>
        <EditorialBackLink href="/promoter/venues" label="RECINTOS" />

        {/* Header */}
        <section className="mb-8 border-b-2 border-black pb-4 sm:pb-6">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-black bg-black text-white">
              <Building2 className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-black/65">{"// FICHA TÉCNICA"}</p>
                <VenueVerificationBadge status={venue.verificationStatus} />
              </div>
              <h1 className="editorial-title mt-1 font-sans text-[1.65rem] font-black uppercase leading-none tracking-tight text-black sm:text-5xl">
                {venue.name}
              </h1>
              <p className="mt-3 flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-black/60">
                <MapPin className="h-3.5 w-3.5" />
                {venue.address.street}, {venue.address.city}, {venue.address.country}
              </p>
            </div>
          </div>

          {isAdmin && pending && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                onClick={handleVerify}
                disabled={verifying}
                className="border border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
              >
                {verifying ? "Verificando…" : "Verificar ficha técnica"}
              </button>
              <span className="font-mono text-[11px] uppercase tracking-widest text-black/65">
                Al verificar, las promotoras ya no podrán editarla
              </span>
              {verifyError && <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]">{verifyError}</span>}
            </div>
          )}

          {!isAdmin && !canEditSheet && (
            <p className="mt-5 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
              Ficha técnica verificada por Gresk. Si algo no es correcto, avísanos para que lo revisemos.
            </p>
          )}
          {!isAdmin && canEditSheet && (
            <p className="mt-5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00]">
              Pendiente de verificar: puedes completar la ficha hasta que Gresk la revise.
            </p>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <CapacitySection venue={venue} onUpdate={setVenue} readOnly={!canEditSheet} />
            <CurfewSection venue={venue} onUpdate={setVenue} readOnly={!canEditSheet} />
            <EvacuationSection venue={venue} onUpdate={setVenue} readOnly={!isAdmin} />
            <LicenseSection venue={venue} onUpdate={setVenue} readOnly={!isAdmin} />
            <LoadingDockSection venue={venue} onUpdate={setVenue} readOnly={!canEditSheet} />
          </div>
          <div className="lg:col-span-1">
            <BookingsSection venueId={venue.id} />
          </div>
        </div>
    </PromoterPage>
  )
}

// ── Sub-componentes compartidos ─────────────────────────────────────────────

function SectionHeader({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <Icon className="h-4 w-4 text-[#FF3B00]" />
      <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">{title}</h2>
    </div>
  )
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
        {label}
      </label>
      <div className="mt-1.5 border border-black bg-white p-3 focus-within:bg-[#F4F1EA]">
        {children}
      </div>
    </div>
  )
}

const inputCls = "w-full bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/55"

// ── Bookings del recinto ─────────────────────────────────────────────────────

const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  HOLD_1: "Hold 1",
  HOLD_2: "Hold 2",
  CONFIRMED: "Confirmado",
  EXPIRED: "Caducada",
  CANCELLED: "Cancelado",
}

const BOOKING_STATUS_STYLE: Record<BookingStatus, string> = {
  HOLD_1: editorialStatusBadge("warning"),
  HOLD_2: editorialStatusBadge("info"),
  CONFIRMED: editorialStatusBadge("success"),
  EXPIRED: editorialStatusBadge("neutral"),
  CANCELLED: editorialStatusBadge("error"),
}

function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
}

function BookingsSection({ venueId }: { venueId: string }) {
  const router = useRouter()
  const [bookings, setBookings] = useState<VenueGanttRow["bars"]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)

  useEffect(() => {
    load()
  }, [venueId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function load() {
    setLoading(true)
    try {
      const from = new Date()
      from.setFullYear(from.getFullYear() - 1)
      const to = new Date()
      to.setFullYear(to.getFullYear() + 2)
      const data = await getVenueGantt({
        from: from.toISOString(),
        to: to.toISOString(),
        venueId,
      })
      setBookings(data.flatMap((row) => row.bars).sort((a, b) => a.start.localeCompare(b.start)))
    } catch {
      setBookings([])
      loadFailed("las reservas")()
    } finally {
      setLoading(false)
    }
  }

  const active = bookings.filter((b) => b.status !== "CANCELLED" && b.status !== "EXPIRED")

  return (
    <section className={`sticky top-8 p-6 ${EDITORIAL_CARD}`}>
      <div className="mb-4 flex items-center justify-between">
        <SectionHeader icon={CalendarClock} title="Bookings" />
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-[#FF3B00]"
        >
          <Plus className="h-3 w-3" />
          Nuevo hold
        </button>
      </div>

      {loading && <p className="font-mono text-xs uppercase tracking-widest text-black/65">Cargando…</p>}

      {!loading && active.length === 0 && (
        <p className="font-mono text-xs uppercase tracking-widest text-black/65">Sin reservas activas en este recinto.</p>
      )}

      {!loading && active.length > 0 && (
        <div className="space-y-2">
          {active.map((b) => (
            <button
              key={b.bookingId}
              onClick={() => router.push(`/promoter/bookings/${b.bookingId}`)}
              className={`w-full p-3 text-left border border-black bg-white transition-colors hover:bg-[#F4F1EA]`}
            >
              <span className={BOOKING_STATUS_STYLE[b.status]}>
                {BOOKING_STATUS_LABEL[b.status]}
              </span>
              <p className="mt-1 font-sans text-sm font-black uppercase tracking-tight text-black">{b.artistName ?? "Artista"}</p>
              <p className="font-mono text-[11px] text-black/60">{formatShortDate(b.start)}</p>
            </button>
          ))}
        </div>
      )}

      {showCreateModal && (
        <CreateHoldModal
          initialVenueId={venueId}
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false)
            load()
          }}
        />
      )}
    </section>
  )
}

// ── Aforos modulares ─────────────────────────────────────────────────────────

function CapacitySection({
  venue,
  onUpdate,
  readOnly = false,
}: {
  venue: VenueResponse
  onUpdate: (v: VenueResponse) => void
  readOnly?: boolean
}) {
  const [adding, setAdding] = useState(false)
  const [code, setCode] = useState("")
  const [label, setLabel] = useState("")
  const [layout, setLayout] = useState<CapacityLayout>("STANDING")
  const [maxCapacity, setMaxCapacity] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleAdd() {
    if (!code.trim() || !label.trim() || !maxCapacity || parseInt(maxCapacity, 10) < 1) return
    setSaving(true)
    setError(null)
    try {
      const updated = await addCapacityConfiguration(venue.id, {
        code: code.trim().toUpperCase(),
        label: label.trim(),
        layout,
        maxCapacity: parseInt(maxCapacity),
      })
      onUpdate(updated)
      setCode(""); setLabel(""); setMaxCapacity(""); setLayout("STANDING"); setAdding(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al añadir el aforo")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={`p-6 ${EDITORIAL_CARD}`}>
      <SectionHeader icon={Users} title="Aforos modulares" />

      {venue.capacityConfigurations.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {venue.capacityConfigurations.map((c) => (
            <span
              key={c.code}
              className="border border-black bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-black"
            >
              {c.label} · {c.maxCapacity.toLocaleString("es-ES")} pax
              <span className="ml-1.5 text-black/60">{LAYOUTS.find((l) => l.value === c.layout)?.label} · #{c.code}</span>
            </span>
          ))}
        </div>
      )}

      {readOnly && venue.capacityConfigurations.length === 0 && (
        <p className="font-mono text-xs uppercase tracking-widest text-black/65">Sin aforos configurados.</p>
      )}

      {readOnly ? null : adding ? (
        <div className="grid gap-3 sm:grid-cols-4">
          <Field label="Código">
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="PISTA" className={inputCls} />
          </Field>
          <Field label="Nombre">
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Pista" className={inputCls} />
          </Field>
          <Field label="Disposición">
            <select value={layout} onChange={(e) => setLayout(e.target.value as CapacityLayout)} className={inputCls}>
              {LAYOUTS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </Field>
          <Field label="Aforo máximo">
            <input type="number" min="1" value={maxCapacity} onChange={(e) => setMaxCapacity(e.target.value)} placeholder="400" className={inputCls} />
          </Field>
          {error && <p className={`sm:col-span-4 font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]`}>{error}</p>}
          <div className="flex gap-2 sm:col-span-4">
            <button
              onClick={() => setAdding(false)}
              className="border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
            >
              Cancelar
            </button>
            <button
              onClick={handleAdd}
              disabled={saving || !code.trim() || !label.trim() || !maxCapacity || parseInt(maxCapacity, 10) < 1}
              className="border border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
            >
              {saving ? "Guardando…" : "Añadir aforo"}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="flex items-center gap-1.5 border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
        >
          <Plus className="h-3 w-3" />
          Añadir aforo
        </button>
      )}
    </section>
  )
}

// ── Curfew ───────────────────────────────────────────────────────────────────

function CurfewSection({
  venue,
  onUpdate,
  readOnly = false,
}: {
  venue: VenueResponse
  onUpdate: (v: VenueResponse) => void
  readOnly?: boolean
}) {
  const [editing, setEditing] = useState(false)
  const [hardCutoff, setHardCutoff] = useState(venue.curfewPolicy?.hardCutoff ?? "03:00")
  const [maxDecibels, setMaxDecibels] = useState(String(venue.curfewPolicy?.maxDecibels ?? "100"))
  const [restrictedDays, setRestrictedDays] = useState<string[]>(venue.curfewPolicy?.restrictedDays ?? [])
  const [notes, setNotes] = useState(venue.curfewPolicy?.notes ?? "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function toggleDay(v: string) {
    setRestrictedDays((prev) => (prev.includes(v) ? prev.filter((d) => d !== v) : [...prev, v]))
  }

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      const updated = await updateCurfew(venue.id, {
        hardCutoff,
        maxDecibels: parseInt(maxDecibels) || 0,
        restrictedDays,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      })
      onUpdate(updated)
      setEditing(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al guardar el curfew")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={`p-6 ${EDITORIAL_CARD}`}>
      <div className="flex items-center justify-between">
        <SectionHeader icon={Volume2} title="Curfew" />
        {!editing && !readOnly && (
          <button onClick={() => setEditing(true)} className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-[#FF3B00]">
            {venue.curfewPolicy ? "Editar" : "Configurar"}
          </button>
        )}
      </div>

      {!editing ? (
        venue.curfewPolicy ? (
          <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-black">
            <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-black/60" />{venue.curfewPolicy.hardCutoff}</span>
            <span>{venue.curfewPolicy.maxDecibels} dB máx.</span>
            {venue.curfewPolicy.restrictedDays.length > 0 && (
              <span className="text-black/60">Restringido: {venue.curfewPolicy.restrictedDays.join(", ")}</span>
            )}
          </div>
        ) : (
          <p className="font-mono text-xs uppercase tracking-widest text-black/65">Sin configurar.</p>
        )
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Hora límite">
              <input type="time" value={hardCutoff} onChange={(e) => setHardCutoff(e.target.value)} className={inputCls} />
            </Field>
            <Field label="dB máximo">
              <input type="number" min="0" value={maxDecibels} onChange={(e) => setMaxDecibels(e.target.value)} className={inputCls} />
            </Field>
          </div>
          <div>
            <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Días restringidos</p>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((d) => (
                <button
                  key={d.value}
                  onClick={() => toggleDay(d.value)}
                  className={`border px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-widest transition-colors ${
                    restrictedDays.includes(d.value) ? "border-black bg-black text-white" : "border-black bg-white text-black hover:bg-black hover:text-white"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <Field label="Notas (opcional)">
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Excepciones, festivos…" className={inputCls} />
          </Field>
          {error && <p className={`font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]`}>{error}</p>}
          <div className="flex gap-2">
            <button onClick={() => setEditing(false)} className="border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white">
              Cancelar
            </button>
            <button onClick={handleSave} disabled={saving} className="border border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50">
              {saving ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

// ── Plan de evacuación ───────────────────────────────────────────────────────

function EvacuationSection({
  venue,
  onUpdate,
  readOnly = false,
}: {
  venue: VenueResponse
  onUpdate: (v: VenueResponse) => void
  readOnly?: boolean
}) {
  const [editing, setEditing] = useState(false)
  const [documentAssetId, setDocumentAssetId] = useState(venue.evacuationPlan?.documentAssetId ?? "")
  const [certifiedCapacity, setCertifiedCapacity] = useState(String(venue.evacuationPlan?.certifiedCapacity ?? ""))
  const [lastReviewedAt, setLastReviewedAt] = useState(venue.evacuationPlan?.lastReviewedAt ?? "")
  const [reviewedBy, setReviewedBy] = useState(venue.evacuationPlan?.reviewedBy ?? "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const valid = documentAssetId.trim() && lastReviewedAt

  async function handleSave() {
    if (!valid) return
    setSaving(true)
    setError(null)
    try {
      const updated = await updateEvacuationPlan(venue.id, {
        documentAssetId: documentAssetId.trim(),
        lastReviewedAt,
        ...(certifiedCapacity ? { certifiedCapacity: parseInt(certifiedCapacity) } : {}),
        ...(reviewedBy.trim() ? { reviewedBy: reviewedBy.trim() } : {}),
      })
      onUpdate(updated)
      setEditing(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al guardar el plan")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={`p-6 ${EDITORIAL_CARD}`}>
      <div className="flex items-center justify-between">
        <SectionHeader icon={ShieldCheck} title="Plan de evacuación" />
        {!editing && !readOnly && (
          <button onClick={() => setEditing(true)} className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-[#FF3B00]">
            {venue.evacuationPlan ? "Editar" : "Configurar"}
          </button>
        )}
      </div>

      {readOnly && (
        <p className="mb-3 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Solo un administrador puede editar esto</p>
      )}

      {!editing ? (
        venue.evacuationPlan ? (
          <div className="text-sm font-semibold text-black">
            <p>Documento {venue.evacuationPlan.documentAssetId}</p>
            <p className="mt-1 font-mono text-[11px] text-black/60">
              Revisado {venue.evacuationPlan.lastReviewedAt}
              {venue.evacuationPlan.reviewedBy && ` por ${venue.evacuationPlan.reviewedBy}`}
              {venue.evacuationPlan.certifiedCapacity != null && ` · aforo certificado ${venue.evacuationPlan.certifiedCapacity.toLocaleString("es-ES")} pax`}
            </p>
          </div>
        ) : (
          <p className="font-mono text-xs uppercase tracking-widest text-black/65">Sin configurar.</p>
        )
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="ID del documento">
              <input value={documentAssetId} onChange={(e) => setDocumentAssetId(e.target.value)} placeholder="asset-evac-plano.pdf" className={inputCls} />
            </Field>
            <Field label="Aforo certificado">
              <input type="number" min="0" value={certifiedCapacity} onChange={(e) => setCertifiedCapacity(e.target.value)} placeholder="2200" className={inputCls} />
            </Field>
            <Field label="Última revisión">
              <input type="date" value={lastReviewedAt} onChange={(e) => setLastReviewedAt(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Revisado por">
              <input value={reviewedBy} onChange={(e) => setReviewedBy(e.target.value)} placeholder="Bombers de Barcelona" className={inputCls} />
            </Field>
          </div>
          {error && <p className={`font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]`}>{error}</p>}
          <div className="flex gap-2">
            <button onClick={() => setEditing(false)} className="border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white">
              Cancelar
            </button>
            <button onClick={handleSave} disabled={saving || !valid} className="border border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50">
              {saving ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

// ── Licencia municipal ───────────────────────────────────────────────────────

function LicenseSection({
  venue,
  onUpdate,
  readOnly = false,
}: {
  venue: VenueResponse
  onUpdate: (v: VenueResponse) => void
  readOnly?: boolean
}) {
  const [adding, setAdding] = useState(false)
  const [licenseNumber, setLicenseNumber] = useState("")
  const [type, setType] = useState<LicenseType>("SPECTACLE_PUBLIC")
  const [issuingAuthority, setIssuingAuthority] = useState("")
  const [validFrom, setValidFrom] = useState("")
  const [validUntil, setValidUntil] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const valid = licenseNumber.trim() && issuingAuthority.trim() && validFrom && validUntil

  async function handleSave() {
    if (!valid) return
    setSaving(true)
    setError(null)
    try {
      const updated = await updateLicense(venue.id, { licenseNumber, type, issuingAuthority, validFrom, validUntil })
      onUpdate(updated)
      setLicenseNumber(""); setIssuingAuthority(""); setValidFrom(""); setValidUntil(""); setAdding(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al guardar la licencia")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={`p-6 ${EDITORIAL_CARD}`}>
      <div className="flex items-center justify-between">
        <SectionHeader icon={FileText} title="Licencias municipales" />
        {!adding && !readOnly && (
          <button onClick={() => setAdding(true)} className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-[#FF3B00]">
            Alta / renovación
          </button>
        )}
      </div>

      {readOnly && (
        <p className="mb-3 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Solo un administrador puede editar esto</p>
      )}

      {venue.licenses.length > 0 && (
        <div className="mb-4 space-y-2">
          {venue.licenses.map((l) => (
            <div key={l.type} className="text-sm font-semibold text-black">
              <p>
                {LICENSE_TYPES.find((t) => t.value === l.type)?.label} · {l.licenseNumber} — {l.issuingAuthority}
                {!l.currentlyValid && (
                  <span className={`ml-2 ${editorialStatusBadge("error")}`}>
                    Caducada
                  </span>
                )}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-black/60">
                Vigente {l.validFrom} → {l.validUntil}
              </p>
            </div>
          ))}
        </div>
      )}

      {!adding && venue.licenses.length === 0 && (
        <p className="font-mono text-xs uppercase tracking-widest text-black/65">Sin licencias registradas.</p>
      )}

      {adding && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tipo">
              <select value={type} onChange={(e) => setType(e.target.value as LicenseType)} className={inputCls}>
                {LICENSE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </Field>
            <Field label="Número de licencia">
              <input value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} placeholder="LIC-BCN-2024-118" className={inputCls} />
            </Field>
            <Field label="Autoridad emisora" className="sm:col-span-2">
              <input value={issuingAuthority} onChange={(e) => setIssuingAuthority(e.target.value)} placeholder="Ayuntamiento de Barcelona" className={inputCls} />
            </Field>
            <Field label="Válida desde">
              <input type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Válida hasta">
              <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className={inputCls} />
            </Field>
          </div>
          {error && <p className={`font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]`}>{error}</p>}
          <div className="flex gap-2">
            <button onClick={() => setAdding(false)} className="border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white">
              Cancelar
            </button>
            <button onClick={handleSave} disabled={saving || !valid} className="border border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50">
              {saving ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

// ── Carga y descarga ─────────────────────────────────────────────────────────

function LoadingDockSection({
  venue,
  onUpdate,
  readOnly = false,
}: {
  venue: VenueResponse
  onUpdate: (v: VenueResponse) => void
  readOnly?: boolean
}) {
  const [editing, setEditing] = useState(false)
  const [windowStart, setWindowStart] = useState(venue.loadingDockSpec?.windowStart ?? "10:00")
  const [windowEnd, setWindowEnd] = useState(venue.loadingDockSpec?.windowEnd ?? "18:00")
  const [accessHeightMeters, setAccessHeightMeters] = useState(String(venue.loadingDockSpec?.accessHeightMeters ?? ""))
  const [accessWidthMeters, setAccessWidthMeters] = useState(String(venue.loadingDockSpec?.accessWidthMeters ?? ""))
  const [maxVehicleWeightKg, setMaxVehicleWeightKg] = useState(String(venue.loadingDockSpec?.maxVehicleWeightKg ?? ""))
  const [dockCount, setDockCount] = useState(String(venue.loadingDockSpec?.dockCount ?? ""))
  const [notes, setNotes] = useState(venue.loadingDockSpec?.notes ?? "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      const updated = await updateLoadingDock(venue.id, {
        windowStart,
        windowEnd,
        ...(accessHeightMeters ? { accessHeightMeters: parseFloat(accessHeightMeters) } : {}),
        ...(accessWidthMeters ? { accessWidthMeters: parseFloat(accessWidthMeters) } : {}),
        ...(maxVehicleWeightKg ? { maxVehicleWeightKg: parseFloat(maxVehicleWeightKg) } : {}),
        ...(dockCount ? { dockCount: parseInt(dockCount) } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      })
      onUpdate(updated)
      setEditing(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al guardar carga/descarga")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={`p-6 ${EDITORIAL_CARD}`}>
      <div className="flex items-center justify-between">
        <SectionHeader icon={Truck} title="Carga y descarga" />
        {!editing && !readOnly && (
          <button onClick={() => setEditing(true)} className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-[#FF3B00]">
            {venue.loadingDockSpec ? "Editar" : "Configurar"}
          </button>
        )}
      </div>

      {!editing ? (
        venue.loadingDockSpec ? (
          <div className="text-sm font-semibold text-black">
            <p>
              Ventana {venue.loadingDockSpec.windowStart}–{venue.loadingDockSpec.windowEnd}
              {venue.loadingDockSpec.dockCount != null && ` · ${venue.loadingDockSpec.dockCount} muelle${venue.loadingDockSpec.dockCount > 1 ? "s" : ""}`}
            </p>
            <p className="mt-1 font-mono text-[11px] text-black/60">
              {venue.loadingDockSpec.accessHeightMeters != null && `Alto máx. ${venue.loadingDockSpec.accessHeightMeters}m · `}
              {venue.loadingDockSpec.accessWidthMeters != null && `Ancho máx. ${venue.loadingDockSpec.accessWidthMeters}m · `}
              {venue.loadingDockSpec.maxVehicleWeightKg != null && `Peso máx. ${venue.loadingDockSpec.maxVehicleWeightKg}kg`}
            </p>
            {venue.loadingDockSpec.notes && <p className="mt-1 font-mono text-[11px] text-black/60">{venue.loadingDockSpec.notes}</p>}
          </div>
        ) : (
          <p className="font-mono text-xs uppercase tracking-widest text-black/65">Sin especificaciones.</p>
        )
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Ventana desde">
              <input type="time" value={windowStart} onChange={(e) => setWindowStart(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Ventana hasta">
              <input type="time" value={windowEnd} onChange={(e) => setWindowEnd(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Nº de muelles">
              <input type="number" min="1" value={dockCount} onChange={(e) => setDockCount(e.target.value)} placeholder="2" className={inputCls} />
            </Field>
            <Field label="Alto máx. (m)">
              <input type="number" step="0.1" min="0" value={accessHeightMeters} onChange={(e) => setAccessHeightMeters(e.target.value)} placeholder="4.2" className={inputCls} />
            </Field>
            <Field label="Ancho máx. (m)">
              <input type="number" step="0.1" min="0" value={accessWidthMeters} onChange={(e) => setAccessWidthMeters(e.target.value)} placeholder="3.5" className={inputCls} />
            </Field>
            <Field label="Peso máx. (kg)">
              <input type="number" step="1" min="0" value={maxVehicleWeightKg} onChange={(e) => setMaxVehicleWeightKg(e.target.value)} placeholder="12000" className={inputCls} />
            </Field>
          </div>
          <Field label="Notas">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Muelle trasero por Carrer de Pamplona…"
              className={`${inputCls} resize-none`}
            />
          </Field>
          {error && <p className={`font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]`}>{error}</p>}
          <div className="flex gap-2">
            <button onClick={() => setEditing(false)} className="border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white">
              Cancelar
            </button>
            <button onClick={handleSave} disabled={saving} className="border border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50">
              {saving ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
