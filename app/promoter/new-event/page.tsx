"use client"

import { Suspense, useCallback, useEffect, useEffectEvent, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  Plus,
  Calendar,
  Clock,
  MapPin,
  Users,
  Building2,
  Trash2,
  X,
  AlertTriangle,
  CheckCircle2,
  Circle,
} from "lucide-react"
import { createShow, updateShow, updateShowVenue, simulateShow, getShow, SHOW_DRAFT_STORAGE_KEY } from "@/lib/api/show"
import type { ShowResponse, CostLineItem, FinancialViabilityReport } from "@/lib/api/types/show"
import { getVenues, addCapacityConfiguration } from "@/lib/api/venue"
import type { VenueResponse, CapacityLayout } from "@/lib/api/types/venue"
import { getEvent } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { getArtistRiders, getEventChecklist, linkRiderToEvent } from "@/lib/api/rider"
import type { ChecklistResponse, RiderResponse } from "@/lib/api/types/rider"
import { ApiError } from "@/lib/api/client"
import { syncListingDetails, syncListingVenue } from "@/lib/promoter/listing-sync"
import { ListingSection } from "@/components/promoter/show-listing-section"
import { VenueSearchCreate } from "@/components/promoter/venue-search-create"
import {
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EDITORIAL_INPUT,
  EditorialBackLink,
  EditorialPageTitle,
  PromoterPage,
  SkeletonBlock,
  editorialStatusBadge,
} from "@/components/ui/editorial"
import { loadFailed } from "@/lib/toast"

const DRAFT_KEY = SHOW_DRAFT_STORAGE_KEY

const COST_CATEGORIES: { label: string; value: CostLineItem["category"] }[] = [
  { label: "Alquiler de sala", value: "VENUE_RENTAL" },
  { label: "Caché artistas", value: "ARTIST_FEES" },
  { label: "Producción / técnica", value: "PRODUCTION_TECHNICAL" },
  { label: "Marketing", value: "MARKETING" },
  { label: "Seguridad", value: "SECURITY" },
  { label: "Seguro", value: "INSURANCE" },
  { label: "Personal", value: "STAFF" },
  { label: "Comisiones de venta", value: "TICKETING_FEES" },
  { label: "Otro", value: "OTHER" },
]

const LAYOUTS: { label: string; value: CapacityLayout }[] = [
  { label: "De pie", value: "STANDING" },
  { label: "Sentado", value: "SEATED" },
  { label: "Mixto", value: "MIXED" },
]

// ── Página principal ────────────────────────────────────────────────────────
// Un solo formulario con todos los apartados visibles (colapsables), sin pasos.
// Cada apartado se guarda contra su propio endpoint. A la derecha, el panel
// "Vínculos" muestra qué piezas de la producción (recinto, ficha pública,
// artistas, rider, simulación) ya están conectadas y cuál es el siguiente paso.

export default function NewShowPage() {
  return (
    <Suspense>
      <NewShowPageContent />
    </Suspense>
  )
}

function NewShowPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  // El enlace "Nueva producción" añade ?new=1 para forzar un formulario en blanco
  // aunque haya un borrador sin terminar — evita reaparecer sobre el show viejo.
  const forceNew = searchParams.get("new") === "1"
  const [show, setShow] = useState<ShowResponse | null>(null)
  const [recovered, setRecovered] = useState(false)
  const [riderLinked, setRiderLinked] = useState(false)
  const [restoring, setRestoring] = useState<boolean>(
    () => !forceNew && typeof window !== "undefined" && !!localStorage.getItem(DRAFT_KEY)
  )

  // Recupera un borrador en curso (mismo navegador) si lo hay.
  useEffect(() => {
    if (forceNew) {
      try { localStorage.removeItem(DRAFT_KEY) } catch { /* localStorage no disponible */ }
      return
    }
    const draftId = typeof window !== "undefined" ? localStorage.getItem(DRAFT_KEY) : null
    if (!draftId) return
    let cancelled = false
    getShow(draftId)
      .then((s) => {
        if (cancelled) return
        if (s.status === "BORRADOR" || s.status === "OPCION_HOLD") {
          setShow(s)
          setRecovered(true)
        } else {
          localStorage.removeItem(DRAFT_KEY)
        }
      })
      .catch(() => localStorage.removeItem(DRAFT_KEY))
      .finally(() => !cancelled && setRestoring(false))
    return () => { cancelled = true }
  }, [forceNew])

  function handleShowCreated(s: ShowResponse) {
    setShow(s)
    try { localStorage.setItem(DRAFT_KEY, s.id) } catch { /* localStorage no disponible */ }
  }

  const handleShowUpdated = useCallback((s: ShowResponse) => {
    setShow((prev) => (prev ? { ...prev, ...s } : s))
  }, [])

  function startOver() {
    try { localStorage.removeItem(DRAFT_KEY) } catch { /* localStorage no disponible */ }
    window.location.href = "/promoter/new-event?new=1"
  }

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/productions" label="PRODUCCIONES" />
      <EditorialPageTitle
        eyebrow="Nueva producción"
        title={show?.name || "Sin nombre"}
        action={
          show && (
            <button onClick={() => router.push(`/promoter/shows/${show.id}`)} className={EDITORIAL_BTN_INVERSE}>
              Ir a la producción →
            </button>
          )
        }
      />

      {recovered && show && (
        <div className="mb-6 flex flex-col gap-3 border border-black bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/70">
            {"// Borrador recuperado: "}{show.name}
          </p>
          <button onClick={startOver} className="font-mono text-[11px] font-bold uppercase tracking-widest text-black hover:text-[#c42e00]">
            Empezar de cero
          </button>
        </div>
      )}

      {restoring ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-40" />
          <SkeletonBlock className="h-24" />
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="order-last space-y-6 lg:order-first">
            <BasicsSection show={show} onSaved={show ? handleShowUpdated : handleShowCreated} />
            <VenueSection show={show} onSaved={handleShowUpdated} />
            <div id="sec-listing" className="scroll-mt-6">
              <ListingSection show={show} onShowUpdate={handleShowUpdated} />
            </div>
            <RiderSection show={show} onLinkedChange={setRiderLinked} />
            <SimulatorSection show={show} onCalculated={handleShowUpdated} />
          </div>
          <aside className="order-first lg:order-last">
            <LinkagePanel show={show} riderLinked={riderLinked} />
          </aside>
        </div>
      )}
    </PromoterPage>
  )
}

// ── Panel de vínculos ────────────────────────────────────────────────────────
// Resume, con datos reales del backend, qué está conectado a la producción.

function LinkagePanel({ show, riderLinked }: { show: ShowResponse | null; riderLinked: boolean }) {
  const eventId = show?.linkedMarketplaceEventId ?? null
  const [event, setEvent] = useState<EventResponse | null>(null)
  const updatedAt = show?.updatedAt

  useEffect(() => {
    if (!eventId) return
    let cancelled = false
    getEvent(eventId).then((e) => { if (!cancelled) setEvent(e) }).catch(() => { if (!cancelled) setEvent(null) })
    return () => { cancelled = true }
  }, [eventId, updatedAt])

  const artistCount = eventId ? (event?.artists?.length ?? 0) : 0

  const items: { key: string; label: string; detail: string; done: boolean; optional?: boolean; href: string }[] = [
    { key: "basics", label: "Datos básicos", done: !!show, href: "#sec-basics",
      detail: show ? new Date(show.scheduledDate ?? show.createdAt).toLocaleDateString("es-ES", { day: "numeric", month: "short" }) : "Nombre y fecha" },
    { key: "venue", label: "Recinto y aforo", done: !!show?.venueBooking, href: "#sec-venue",
      detail: show?.venueBooking ? `${show.venueBooking.venueName} · ${show.venueBooking.confirmedCapacity.toLocaleString("es-ES")} pax` : "Sin recinto" },
    { key: "listing", label: "Ficha pública", done: !!eventId, href: "#sec-listing",
      detail: eventId ? "Borrador creado" : "Sin ficha" },
    { key: "artists", label: "Cartel", done: artistCount > 0, href: "#sec-listing",
      detail: artistCount > 0 ? `${artistCount} artista${artistCount !== 1 ? "s" : ""}` : "Sin artistas" },
    { key: "rider", label: "Rider técnico", done: riderLinked, optional: true, href: "#sec-rider",
      detail: riderLinked ? "Vinculado" : "Sin vincular" },
    { key: "sim", label: "Viabilidad", done: !!show?.financialSimulation, optional: true, href: "#sec-sim",
      detail: show?.financialSimulation ? "Simulada" : "Sin simular" },
  ]
  const required = items.filter((i) => !i.optional)
  const next = items.find((i) => !i.done && !i.optional) ?? items.find((i) => !i.done)
  const doneCount = items.filter((i) => i.done).length

  return (
    <div className={`${EDITORIAL_CARD} lg:sticky lg:top-6`}>
      <div className="border-b-2 border-black px-4 py-3">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-black/65">{"// Vínculos"}</p>
        <p className="mt-1 font-sans text-2xl font-black uppercase leading-none text-black">
          {doneCount}<span className="text-black/55"> / {items.length}</span>
        </p>
        <div className="mt-2 h-1.5 w-full border border-black bg-white">
          <div className="h-full bg-black transition-all" style={{ width: `${(doneCount / items.length) * 100}%` }} />
        </div>
      </div>
      <ul className="hidden divide-y divide-black/15 lg:block">
        {items.map((i) => (
          <li key={i.key}>
            <a href={i.href} className="flex items-start gap-3 px-4 py-2.5 transition-colors hover:bg-[#F4F1EA]">
              {i.done
                ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-black" />
                : <Circle className={`mt-0.5 h-4 w-4 shrink-0 ${i.optional ? "text-black/55" : "text-[#c42e00]"}`} />}
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black">
                  {i.label}{i.optional && <span className="ml-1 text-black/55">· opcional</span>}
                </p>
                <p className="truncate font-mono text-[11px] uppercase tracking-widest text-black/65">{i.detail}</p>
              </div>
            </a>
          </li>
        ))}
      </ul>
      <div className="border-t-2 border-black px-4 py-3 max-lg:border-t">
        {next ? (
          <a href={next.href} className="font-mono text-[11px] font-bold uppercase tracking-widest text-black hover:text-[#c42e00]">
            Siguiente: {next.label} -&gt;
          </a>
        ) : (
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black">Todo conectado</p>
        )}
        {show && required.every((i) => i.done) && (
          <Link href={`/promoter/shows/${show.id}`} className="mt-2 block font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00] hover:underline">
            Confirmar y abrir venta →
          </Link>
        )}
      </div>
    </div>
  )
}

// ── Envoltorio de apartado colapsable ────────────────────────────────────────

function SectionCard({
  id,
  index,
  title,
  subtitle,
  complete,
  disabled,
  disabledHint,
  defaultOpen = true,
  children,
}: {
  id: string
  index: string
  title: string
  subtitle: string
  complete: boolean
  disabled?: boolean
  disabledHint?: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section id={id} className={`scroll-mt-6 p-6 ${EDITORIAL_CARD} ${disabled ? "border-dashed opacity-60" : ""}`}>
      <button
        onClick={() => !disabled && setOpen((o) => !o)}
        disabled={disabled}
        className="flex w-full items-start justify-between gap-4 text-left disabled:cursor-not-allowed"
      >
        <div>
          <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">
            <span className="text-[#c42e00]">{index}</span> / {title}
            {complete && <CheckCircle2 className="ml-2 inline h-4 w-4 align-[-2px] text-black" />}
          </h2>
          <p className="mt-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
            {disabled ? disabledHint : subtitle}
          </p>
        </div>
        {!disabled && (
          <span className="shrink-0 font-mono text-xs font-bold uppercase tracking-widest text-black">
            {open ? "Ocultar" : "Mostrar"}
          </span>
        )}
      </button>
      {!disabled && open && <div className="mt-5">{children}</div>}
    </section>
  )
}

// ── 01 Datos básicos ─────────────────────────────────────────────────────────

function BasicsSection({
  show,
  onSaved,
}: {
  show: ShowResponse | null
  onSaved: (s: ShowResponse) => void
}) {
  const [name, setName] = useState(show?.name ?? "")
  const [date, setDate] = useState(show?.scheduledDate ? toLocalDate(show.scheduledDate) : "")
  const [time, setTime] = useState(show?.scheduledDate ? toLocalTime(show.scheduledDate) : "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const todayStr = toLocalDate(new Date().toISOString())
  const dateIsValid =
    date.length > 0 && date >= todayStr &&
    (date > todayStr || (time.length > 0 && new Date(`${date}T${time}:00`).getTime() > Date.now()))
  const valid = name.trim().length > 0 && dateIsValid && time.length > 0

  async function handleSave() {
    if (!valid) return
    setSaving(true)
    setError(null)
    setWarning(null)
    setSaved(false)
    try {
      const iso = new Date(`${date}T${time}:00`).toISOString()
      const result = show
        ? await updateShow(show.id, { name: name.trim(), scheduledDate: iso })
        : await createShow({ name: name.trim(), tentativeDate: iso })
      onSaved(result)
      setSaved(true)
      // El backend no propaga nombre/fecha a la ficha pública ya creada.
      if (show) setWarning(await syncListingDetails(result))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al guardar el show")
    } finally {
      setSaving(false)
    }
  }

  return (
    <SectionCard
      id="sec-basics"
      index="01"
      title="Datos básicos"
      subtitle="Nombre, fecha y hora del show"
      complete={!!show?.name}
    >
      <label className="block">
        <Label>Nombre del show</Label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej: Night Waves · Sesión Electrónica"
          className={`mt-1.5 text-base font-bold ${EDITORIAL_INPUT}`}
          maxLength={80}
        />
      </label>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <Label>Fecha</Label>
          <div className="relative mt-1.5">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black/60" />
            <input type="date" value={date} min={todayStr} onChange={(e) => setDate(e.target.value)} className={`pl-9 ${EDITORIAL_INPUT}`} />
          </div>
        </label>
        <label className="block">
          <Label>Hora</Label>
          <div className="relative mt-1.5">
            <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black/60" />
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={`pl-9 ${EDITORIAL_INPUT}`} />
          </div>
        </label>
      </div>

      {date && !dateIsValid && (
        <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">[ ! ] La fecha y hora deben ser futuras</p>
      )}
      <Feedback error={error} warning={warning} saved={saved ? (show ? "Actualizado" : "Producción creada") : null} />

      <button onClick={handleSave} disabled={!valid || saving} className={`mt-4 ${EDITORIAL_BTN_INVERSE}`}>
        {saving ? "Guardando…" : show ? "Actualizar" : "Crear producción"}
      </button>
    </SectionCard>
  )
}

function toLocalDate(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}
function toLocalTime(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

// ── 02 Recinto y aforo ───────────────────────────────────────────────────────

function VenueSection({
  show,
  onSaved,
}: {
  show: ShowResponse | null
  onSaved: (s: ShowResponse) => void
}) {
  const [venues, setVenues] = useState<VenueResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [creatingVenue, setCreatingVenue] = useState(false)
  const [venueId, setVenueId] = useState<string | null>(show?.venueBooking?.venueId ?? null)
  const [capacityConfigCode, setCapacityConfigCode] = useState<string | null>(show?.venueBooking?.capacityConfigCode ?? null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)

  useEffect(() => {
    getVenues().then(setVenues).catch(loadFailed("los recintos")).finally(() => setLoading(false))
  }, [])

  const selectedVenue = venues.find((v) => v.id === venueId) ?? null

  function selectVenue(v: VenueResponse) {
    setVenueId(v.id)
    setCapacityConfigCode(null)
  }

  function handleVenueCreated(v: VenueResponse) {
    setVenues((prev) => [...prev, v])
    selectVenue(v)
    setCreatingVenue(false)
  }

  async function handleSave(vId: string, code: string) {
    if (!show) return
    setSaving(true)
    setError(null)
    setWarning(null)
    try {
      const result = await updateShowVenue(show.id, { venueId: vId, capacityConfigCode: code })
      onSaved(result)
      // El backend no actualiza el recinto de la ficha pública ya creada.
      setWarning(await syncListingVenue(result))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al asignar el recinto")
    } finally {
      setSaving(false)
    }
  }

  function selectCapacity(c: VenueResponse["capacityConfigurations"][number]) {
    if (!venueId) return
    setCapacityConfigCode(c.code)
    handleSave(venueId, c.code)
  }

  return (
    <SectionCard
      id="sec-venue"
      index="02"
      title="Recinto y aforo"
      subtitle="Elige un recinto registrado y su aforo modular"
      complete={!!show?.venueBooking}
      disabled={!show}
      disabledHint="Guarda antes los datos básicos"
    >
      {loading ? (
        <p className="font-mono text-xs uppercase tracking-widest text-black/65">Cargando recintos…</p>
      ) : creatingVenue ? (
        <QuickVenueForm onCancel={() => setCreatingVenue(false)} onCreated={handleVenueCreated} />
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            {venues.map((v) => (
              <button
                key={v.id}
                onClick={() => selectVenue(v)}
                className={`flex items-start gap-3 border border-black p-3 text-left transition-colors ${
                  venueId === v.id ? "bg-black text-white" : "bg-white hover:bg-[#F4F1EA]"
                }`}
              >
                <Building2 className={`mt-0.5 h-4 w-4 shrink-0 ${venueId === v.id ? "text-white/70" : "text-black/60"}`} />
                <div className="min-w-0">
                  <p className="truncate font-sans text-sm font-black uppercase">{v.name}</p>
                  <p className={`truncate font-mono text-[11px] uppercase tracking-widest ${venueId === v.id ? "text-white/70" : "text-black/65"}`}>
                    {v.address.city} · {v.capacityConfigurations.length} aforo{v.capacityConfigurations.length !== 1 ? "s" : ""}
                  </p>
                </div>
              </button>
            ))}
            <button
              onClick={() => setCreatingVenue(true)}
              className="flex items-center justify-center gap-1.5 border border-dashed border-black bg-white p-3 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
            >
              <Plus className="h-4 w-4" />
              Registrar nuevo recinto
            </button>
          </div>

          {selectedVenue && (
            <div className="mt-6">
              {selectedVenue.capacityConfigurations.length === 0 ? (
                <InlineCapacityForm
                  venueId={selectedVenue.id}
                  onCreated={(updatedVenue) => {
                    setVenues((prev) => prev.map((v) => (v.id === updatedVenue.id ? updatedVenue : v)))
                    const newest = updatedVenue.capacityConfigurations[updatedVenue.capacityConfigurations.length - 1]
                    if (newest) {
                      setCapacityConfigCode(newest.code)
                      handleSave(updatedVenue.id, newest.code)
                    }
                  }}
                />
              ) : (
                <>
                  <Label>Aforo modular</Label>
                  <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                    {selectedVenue.capacityConfigurations.map((c) => (
                      <button
                        key={c.code}
                        onClick={() => selectCapacity(c)}
                        disabled={saving}
                        className={`flex items-center justify-between border border-black px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-widest transition-colors disabled:opacity-50 ${
                          capacityConfigCode === c.code ? "bg-black text-white" : "bg-white hover:bg-[#F4F1EA]"
                        }`}
                      >
                        <span className="flex items-center gap-2"><Users className="h-3.5 w-3.5" />{c.label}</span>
                        <span>{c.maxCapacity.toLocaleString("es-ES")} pax</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {selectedVenue && (
            <Link href={`/promoter/venues/${selectedVenue.id}`} target="_blank" className="mt-4 inline-block font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 hover:text-[#c42e00]">
              <MapPin className="mr-1 inline h-3 w-3" />Ver ficha técnica (hora límite, evacuación, carga) -&gt;
            </Link>
          )}
        </>
      )}
      <Feedback error={error} warning={warning} saved={null} />
    </SectionCard>
  )
}

function QuickVenueForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void
  onCreated: (v: VenueResponse) => void
}) {
  return (
    <div className={`p-5 ${EDITORIAL_CARD}`}>
      <div className="flex items-center justify-between">
        <p className="font-sans text-sm font-black uppercase text-black">Nuevo recinto</p>
        <button onClick={onCancel} aria-label="Cancelar" className="flex h-7 w-7 items-center justify-center border-2 border-black transition-colors hover:bg-black hover:text-white">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="mt-4">
        <VenueSearchCreate onCancel={onCancel} onCreated={onCreated} />
      </div>
    </div>
  )
}

function InlineCapacityForm({
  venueId,
  onCreated,
}: {
  venueId: string
  onCreated: (v: VenueResponse) => void
}) {
  const [code, setCode] = useState("")
  const [label, setLabel] = useState("")
  const [layout, setLayout] = useState<CapacityLayout>("STANDING")
  const [maxCapacity, setMaxCapacity] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const valid = code.trim().length > 0 && label.trim().length > 0 && maxCapacity.trim().length > 0 && parseInt(maxCapacity, 10) >= 1

  async function handleSubmit() {
    if (!valid) return
    setSaving(true)
    setError(null)
    try {
      const updated = await addCapacityConfiguration(venueId, {
        code: code.trim().toUpperCase(),
        label: label.trim(),
        layout,
        maxCapacity: parseInt(maxCapacity, 10),
      })
      onCreated(updated)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al añadir el aforo")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={`p-5 ${EDITORIAL_CARD}`}>
      <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">
        <AlertTriangle className="h-4 w-4" />
        Este recinto todavía no tiene aforos — añade el primero
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <label className="block"><Label>Código</Label><input value={code} onChange={(e) => setCode(e.target.value)} placeholder="PISTA" className={`mt-1.5 ${EDITORIAL_INPUT}`} /></label>
        <label className="block"><Label>Nombre</Label><input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Pista" className={`mt-1.5 ${EDITORIAL_INPUT}`} /></label>
        <label className="block">
          <Label>Disposición</Label>
          <select value={layout} onChange={(e) => setLayout(e.target.value as CapacityLayout)} className={`mt-1.5 ${EDITORIAL_INPUT}`}>
            {LAYOUTS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </label>
        <label className="block"><Label>Aforo máx.</Label><input type="number" min="1" value={maxCapacity} onChange={(e) => setMaxCapacity(e.target.value)} placeholder="400" className={`mt-1.5 ${EDITORIAL_INPUT}`} /></label>
      </div>
      <Feedback error={error} warning={null} saved={null} />
      <button onClick={handleSubmit} disabled={saving || !valid} className={`mt-4 ${EDITORIAL_BTN_INVERSE}`}>
        {saving ? "Guardando…" : "Añadir aforo"}
      </button>
    </div>
  )
}

// ── 04 Rider técnico ─────────────────────────────────────────────────────────
// El checklist de rider cuelga del Event (ficha pública) y el backend admite UN
// solo rider por evento, así que se ofrecen los riders publicados de los
// artistas del cartel y se vincula el elegido.

function RiderSection({
  show,
  onLinkedChange,
}: {
  show: ShowResponse | null
  onLinkedChange: (linked: boolean) => void
}) {
  const eventId = show?.linkedMarketplaceEventId ?? null
  const updatedAt = show?.updatedAt
  const [event, setEvent] = useState<EventResponse | null>(null)
  const [checklist, setChecklist] = useState<ChecklistResponse | null>(null)
  const [riders, setRiders] = useState<(RiderResponse & { artistName: string })[]>([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState("")
  const [linking, setLinking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!eventId) { setEvent(null); setChecklist(null); setRiders([]); onLinkedChange(false); return }
    let cancelled = false
    setLoading(true)
    ;(async () => {
      try {
        const ev = await getEvent(eventId)
        if (cancelled) return
        setEvent(ev)
        let cl: ChecklistResponse | null = null
        try {
          cl = await getEventChecklist(eventId)
        } catch (e) {
          if (!(e instanceof ApiError && (e.status === 404 || e.status === 400))) throw e
        }
        if (cancelled) return
        setChecklist(cl)
        onLinkedChange(!!cl)
        if (!cl) {
          const lists = await Promise.all(
            (ev.artists ?? []).map((a) =>
              getArtistRiders(a.id)
                .then((rs) => rs.filter((r) => r.status === "PUBLISHED" && !r.archived).map((r) => ({ ...r, artistName: a.name })))
                .catch(() => [])
            )
          )
          if (!cancelled) setRiders(lists.flat())
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "No se pudo cargar el rider")
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [eventId, updatedAt, onLinkedChange])

  async function handleLink() {
    if (!eventId || !selected) return
    setLinking(true)
    setError(null)
    try {
      const cl = await linkRiderToEvent(eventId, selected)
      setChecklist(cl)
      onLinkedChange(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al vincular el rider")
    } finally {
      setLinking(false)
    }
  }

  const artists = event?.artists ?? []

  return (
    <SectionCard
      id="sec-rider"
      index="04"
      title="Rider"
      subtitle="Vincula el rider listo del cabeza de cartel para generar el checklist"
      complete={!!checklist}
      disabled={!eventId}
      disabledHint="Guarda antes la ficha pública y el cartel"
      defaultOpen={false}
    >
      {loading ? (
        <p className="font-mono text-xs uppercase tracking-widest text-black/65">Cargando riders…</p>
      ) : checklist ? (
        <div className="border border-black bg-[#F4F1EA] p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black">Rider vinculado · checklist creado</p>
            <span className={editorialStatusBadge(checklist.completionPercent >= 100 ? "success" : "info")}>{Math.round(checklist.completionPercent)}%</span>
          </div>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">
            {checklist.items.length} elemento{checklist.items.length !== 1 ? "s" : ""} por confirmar con la sala. Se gestiona desde el panel de la promotora.
          </p>
          <Link href="/promoter" className="mt-3 inline-block font-mono text-[11px] font-bold uppercase tracking-widest text-black hover:text-[#c42e00]">
            Abrir checklist →
          </Link>
        </div>
      ) : artists.length === 0 ? (
        <p className="border border-dashed border-black p-4 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          Añade primero artistas al cartel en la ficha pública: el rider se elige entre los suyos.
        </p>
      ) : riders.length === 0 ? (
        <div className="border border-dashed border-black p-4">
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            Ningún artista del cartel tiene un rider listo.
          </p>
          <Link href="/promoter/riders/new" target="_blank" className="mt-2 inline-block font-mono text-[11px] font-bold uppercase tracking-widest text-black hover:text-[#c42e00]">
            Crear un rider →
          </Link>
        </div>
      ) : (
        <>
          <Label>Riders listos del cartel</Label>
          <div className="mt-1.5 space-y-1.5">
            {riders.map((r) => (
              <button
                key={r.id}
                onClick={() => setSelected(r.id)}
                className={`flex w-full items-center justify-between gap-3 border border-black px-4 py-2.5 text-left transition-colors ${
                  selected === r.id ? "bg-black text-white" : "bg-white hover:bg-[#F4F1EA]"
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-sans text-sm font-black uppercase">{r.name}</span>
                  <span className={`block truncate font-mono text-[11px] uppercase tracking-widest ${selected === r.id ? "text-white/70" : "text-black/65"}`}>
                    {r.artistName} · {r.lineItems.length} ítem{r.lineItems.length !== 1 ? "s" : ""}
                  </span>
                </span>
              </button>
            ))}
          </div>
          {artists.length > 1 && (
            <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-black/65">
              Un evento admite un único rider técnico: elige el del cabeza de cartel o el que condicione la producción.
            </p>
          )}
          <button onClick={handleLink} disabled={!selected || linking} className={`mt-4 ${EDITORIAL_BTN_INVERSE}`}>
            {linking ? "Vinculando…" : "Vincular rider"}
          </button>
        </>
      )}
      <Feedback error={error} warning={null} saved={null} />
    </SectionCard>
  )
}

// ── 05 Simulador de viabilidad ───────────────────────────────────────────────

function SimulatorSection({
  show,
  onCalculated,
}: {
  show: ShowResponse | null
  onCalculated: (s: ShowResponse) => void
}) {
  const [costLineItems, setCostLineItems] = useState<CostLineItem[]>(show?.financialSimulation?.costLineItems ?? [])
  const [avgTicketPrice, setAvgTicketPrice] = useState(String(show?.financialSimulation?.avgTicketPrice ?? ""))
  const [expectedSelloutPercent, setExpectedSelloutPercent] = useState(String(show?.financialSimulation?.expectedSelloutPercent ?? "70"))
  const [report, setReport] = useState<FinancialViabilityReport | null>(null)
  const [calculating, setCalculating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pricePrefilled, setPricePrefilled] = useState<number | null>(null)
  const eventId = show?.linkedMarketplaceEventId ?? null

  const hasPrice = useEffectEvent(() => avgTicketPrice.trim() !== "")

  // Si todavía no hay precio medio, usa el de la ficha pública (misma producción).
  useEffect(() => {
    if (!eventId || hasPrice()) return
    let cancelled = false
    getEvent(eventId).then((e) => {
      if (cancelled || !e.amount) return
      setAvgTicketPrice((prev) => prev || String(e.amount))
      setPricePrefilled(e.amount)
    }).catch(() => {})
    return () => { cancelled = true }
  }, [eventId])

  function addLineItem() {
    setCostLineItems((p) => [...p, { category: "VENUE_RENTAL", label: "", amount: 0, nature: "FIXED" }])
  }
  function updateLineItem(idx: number, patch: Partial<CostLineItem>) {
    setCostLineItems((p) => p.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
  }
  function removeLineItem(idx: number) {
    setCostLineItems((p) => p.filter((_, i) => i !== idx))
  }

  const capacity = show?.venueBooking?.confirmedCapacity ?? 0
  const canCalculate = !!show && capacity > 0 && avgTicketPrice.trim().length > 0

  async function handleCalculate() {
    if (!show) return
    setError(null)
    setCalculating(true)
    try {
      const result = await simulateShow(show.id, {
        costLineItems,
        avgTicketPrice: parseFloat(avgTicketPrice) || 0,
        expectedSelloutPercent: parseFloat(expectedSelloutPercent) || 0,
        currency: "EUR",
      })
      setReport(result)
      // Refresca el show para que el panel de vínculos vea la simulación guardada.
      getShow(show.id).then(onCalculated).catch(() => {})
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al calcular la simulación")
    } finally {
      setCalculating(false)
    }
  }

  return (
    <SectionCard
      id="sec-sim"
      index="05"
      title="Simulador de viabilidad"
      subtitle="Costes y precio estimado para ver el punto de equilibrio (P&L borrador)"
      complete={!!show?.financialSimulation}
      disabled={!show}
      disabledHint="Guarda antes los datos básicos y el recinto"
      defaultOpen={false}
    >
      {!capacity && show && (
        <p className="mb-4 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">
          <AlertTriangle className="h-3.5 w-3.5" />
          Asigna un recinto y aforo antes de simular.
        </p>
      )}

      <div className="mb-2 flex items-center justify-between">
        <Label>Costes</Label>
        <button onClick={addLineItem} className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black hover:text-[#c42e00]">
          <Plus className="h-3 w-3" />
          Añadir coste
        </button>
      </div>

      {costLineItems.length === 0 ? (
        <p className="border border-dashed border-black p-4 font-mono text-[11px] uppercase tracking-widest text-black/65">
          Sin costes todavía — añade alquiler de sala, caché, comisiones…
        </p>
      ) : (
        <div className="space-y-2">
          {costLineItems.map((item, idx) => (
            <div key={idx} className="grid grid-cols-2 items-center gap-2 border border-black bg-white p-2 sm:grid-cols-12">
              <select
                aria-label="Categoría"
                value={item.category}
                onChange={(e) => updateLineItem(idx, { category: e.target.value as CostLineItem["category"] })}
                className="col-span-2 border border-black bg-white px-1.5 py-1.5 font-mono text-[11px] font-bold uppercase text-black outline-none sm:col-span-3"
              >
                {COST_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
              <input
                aria-label="Concepto"
                value={item.label}
                onChange={(e) => updateLineItem(idx, { label: e.target.value })}
                placeholder="Concepto"
                className="col-span-2 border border-black bg-white px-2 py-1.5 font-mono text-xs text-black outline-none placeholder:text-black/55 focus:bg-[#F4F1EA] sm:col-span-4"
              />
              <input
                aria-label="Importe"
                type="number"
                min="0"
                step="0.01"
                value={item.amount || ""}
                onChange={(e) => updateLineItem(idx, { amount: parseFloat(e.target.value) || 0 })}
                placeholder="0.00 €"
                className="col-span-1 border border-black bg-white px-2 py-1.5 font-mono text-xs font-bold text-black outline-none placeholder:text-black/55 focus:bg-[#F4F1EA] sm:col-span-2"
              />
              <select
                aria-label="Tipo de coste"
                value={item.nature}
                onChange={(e) => updateLineItem(idx, { nature: e.target.value as CostLineItem["nature"] })}
                className="col-span-1 border border-black bg-white px-1.5 py-1.5 font-mono text-[11px] font-bold uppercase text-black outline-none sm:col-span-2"
              >
                <option value="FIXED">Fijo</option>
                <option value="VARIABLE_PER_ATTENDEE">Por asistente</option>
              </select>
              <button onClick={() => removeLineItem(idx)} aria-label="Quitar coste" className="col-span-2 flex justify-end text-black/60 hover:text-[#c42e00] sm:col-span-1">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <Label>Precio medio de entrada (€)</Label>
          <input
            type="number" min="0" step="0.5"
            value={avgTicketPrice}
            onChange={(e) => { setAvgTicketPrice(e.target.value); setPricePrefilled(null) }}
            placeholder="25.00"
            className={`mt-1.5 text-lg font-black ${EDITORIAL_INPUT}`}
          />
          {pricePrefilled != null && (
            <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-black/65">Tomado de la ficha pública</p>
          )}
        </label>
        <label className="block">
          <Label>% de aforo esperado vendido</Label>
          <input
            type="number" min="1" max="100" step="1"
            value={expectedSelloutPercent}
            onChange={(e) => setExpectedSelloutPercent(e.target.value)}
            className={`mt-1.5 text-lg font-black ${EDITORIAL_INPUT}`}
          />
        </label>
      </div>

      <Feedback error={error} warning={null} saved={null} />

      <button onClick={handleCalculate} disabled={!canCalculate || calculating} className={`mt-6 w-full ${EDITORIAL_BTN_INVERSE}`}>
        {calculating ? "Calculando…" : "Calcular viabilidad"}
      </button>

      {report && <ViabilityReportCard report={report} />}
    </SectionCard>
  )
}

function ViabilityReportCard({ report }: { report: FinancialViabilityReport }) {
  return (
    <div className="mt-6 border border-black bg-[#F4F1EA] p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-black/65">{"// Resultado"}</p>
        <span className={`inline-flex items-center gap-1 ${editorialStatusBadge(report.viable ? "success" : "warning")}`}>
          {report.viable ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
          {report.viable ? "Viable" : "Ajustado"}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-px border border-black bg-black sm:grid-cols-3">
        <Stat label="Punto de equilibrio" value={`${report.breakEvenAttendees.toLocaleString("es-ES")} pax`} />
        <Stat label="% aforo para cubrir costes" value={`${report.breakEvenPercentOfCapacity.toFixed(1)}%`} />
        <Stat label="Asistencia proyectada" value={report.projectedAttendance.toLocaleString("es-ES")} />
        <Stat label="Ingresos proyectados" value={`${report.projectedRevenue.toLocaleString("es-ES")}€`} />
        <Stat label="Beneficio proyectado" value={`${report.projectedProfit.toLocaleString("es-ES")}€`} negative={report.projectedProfit < 0} />
        <Stat label="Margen de seguridad" value={`${report.marginOfSafetyPercent.toFixed(1)}%`} />
      </div>
    </div>
  )
}

function Stat({ label, value, negative }: { label: string; value: string; negative?: boolean }) {
  return (
    <div className="bg-white p-3">
      <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/65">{label}</p>
      <p className={`mt-0.5 font-mono text-base font-black ${negative ? "text-[#c42e00]" : "text-black"}`}>{value}</p>
    </div>
  )
}

// ── Sub-componentes ─────────────────────────────────────────────────────────

function Label({ children }: { children: React.ReactNode }) {
  return <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">{children}</span>
}

function Feedback({ error, warning, saved }: { error: string | null; warning: string | null; saved: string | null }) {
  return (
    <>
      {error && <p className="mt-3 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">[ ! ] {error}</p>}
      {warning && <p className="mt-3 border border-[#FF3B00] p-2 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">[ ! ] {warning}</p>}
      {saved && <p className="mt-3 flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-widest text-black"><CheckCircle2 className="h-3.5 w-3.5" />{saved}</p>}
    </>
  )
}
