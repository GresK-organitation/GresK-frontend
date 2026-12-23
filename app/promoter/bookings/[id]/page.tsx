"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Loader2, CheckCircle2, Circle, Building2 } from "lucide-react"
import {
  getBooking,
  promoteBooking,
  cancelBooking,
  rescheduleBooking,
  completeMilestone,
  skipMilestone,
  getDaySheet,
  updateDaySheet,
  type BookingResponse,
  type BookingStatus,
  type DaySheet,
} from "@/lib/api/bookings"
import { createShow, SHOW_DRAFT_STORAGE_KEY } from "@/lib/api/shows"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EDITORIAL_INPUT,
  EditorialBackLink,
  EmptyBlock,
  PromoterPage,
  SectionHeading,
  SkeletonBlock,
  editorialStatusBadge,
} from "@/components/ui/editorial"
import { endOfDay, toDateInput, toInstant } from "@/lib/utils/date-input"
import { toast } from "@/lib/toast"

const STATUS_LABEL: Record<BookingStatus, string> = {
  HOLD_1: "Hold 1",
  HOLD_2: "Hold 2",
  CONFIRMED: "Confirmado",
  EXPIRED: "Caducada",
  CANCELLED: "Cancelado",
}

const STATUS_STYLE: Record<BookingStatus, string> = {
  HOLD_1: editorialStatusBadge("warning"),
  HOLD_2: editorialStatusBadge("info"),
  CONFIRMED: editorialStatusBadge("success"),
  EXPIRED: editorialStatusBadge("neutral"),
  CANCELLED: editorialStatusBadge("error"),
}

const PROMOTE_LABEL: Partial<Record<BookingStatus, string>> = {
  HOLD_1: "Subir a Hold 2",
  HOLD_2: "Confirmar",
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
}

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const [booking, setBooking] = useState<BookingResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [promoting, setPromoting] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [confirmingMilestone, setConfirmingMilestone] = useState<string | null>(null)

  const [showReschedule, setShowReschedule] = useState(false)
  const [newDate, setNewDate] = useState("")
  const [rescheduling, setRescheduling] = useState(false)

  // Pasar a segunda opción necesita una caducidad nueva
  const [showPromote, setShowPromote] = useState(false)
  const [newExpiry, setNewExpiry] = useState("")

  const [creatingShow, setCreatingShow] = useState(false)

  const [daySheetText, setDaySheetText] = useState("")
  const [daySheetLoaded, setDaySheetLoaded] = useState(false)
  const [savingDaySheet, setSavingDaySheet] = useState(false)

  useEffect(() => {
    load()
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function load() {
    try {
      setLoading(true)
      setError(null)
      const data = await getBooking(id)
      setBooking(data)
      setNewDate(toDateInput(data.eventDate))
    } catch {
      setError("No se pudo cargar la reserva")
    } finally {
      setLoading(false)
    }
  }

  async function loadDaySheet() {
    try {
      const data: DaySheet = (await getDaySheet(id)) ?? {
        showDate: toDateInput(booking!.eventDate),
        entries: [{ time: "18:00", type: "SOUNDCHECK", label: "Prueba de sonido", notes: null }],
      }
      setDaySheetText(JSON.stringify(data, null, 2))
      setDaySheetLoaded(true)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se ha podido cargar la hoja de ruta")
    }
  }

  async function handlePromote() {
    if (booking?.status === "HOLD_1" && !newExpiry) {
      setShowPromote(true)
      return
    }
    try {
      setPromoting(true)
      setError(null)
      const updated = await promoteBooking(id, booking?.status === "HOLD_1"
        ? { targetStatus: "HOLD_2", newHoldExpiresAt: endOfDay(newExpiry) }
        : { targetStatus: "CONFIRMED" })
      setBooking(updated)
      setShowPromote(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al subir de nivel")
    } finally {
      setPromoting(false)
    }
  }

  async function handleCancel() {
    if (!confirm("¿Cancelar esta reserva?")) return
    try {
      setCancelling(true)
      const updated = await cancelBooking(id)
      setBooking(updated)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al cancelar")
    } finally {
      setCancelling(false)
    }
  }

  async function handleReschedule() {
    if (!newDate) return
    try {
      setRescheduling(true)
      const updated = await rescheduleBooking(id, toInstant(newDate))
      setBooking(updated)
      setShowReschedule(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al reprogramar")
    } finally {
      setRescheduling(false)
    }
  }

  async function handleCompleteMilestone(milestoneId: string) {
    try {
      setConfirmingMilestone(milestoneId)
      const updated = await completeMilestone(id, milestoneId)
      setBooking(updated)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se ha podido guardar el hito")
    } finally {
      setConfirmingMilestone(null)
    }
  }

  async function handleSkipMilestone(milestoneId: string) {
    try {
      setConfirmingMilestone(milestoneId)
      const updated = await skipMilestone(id, milestoneId)
      setBooking(updated)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se ha podido guardar el hito")
    } finally {
      setConfirmingMilestone(null)
    }
  }

  async function handleCreateProduction() {
    if (!booking) return
    setCreatingShow(true)
    setError(null)
    try {
      const show = await createShow({
        name: `${booking.artistName ?? "Show"} · ${booking.venueName}`,
        tentativeDate: booking.eventDate,
      })
      try { localStorage.setItem(SHOW_DRAFT_STORAGE_KEY, show.id) } catch { /* localStorage no disponible */ }
      router.push("/promoter/new-event")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al crear la producción")
      setCreatingShow(false)
    }
  }

  async function handleSaveDaySheet() {
    let parsed: DaySheet
    try {
      parsed = JSON.parse(daySheetText)
    } catch {
      toast.error("La hoja de ruta tiene que ser un JSON válido")
      return
    }
    try {
      setSavingDaySheet(true)
      setBooking(await updateDaySheet(id, parsed))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se ha podido guardar la hoja de ruta")
    } finally {
      setSavingDaySheet(false)
    }
  }

  if (loading) {
    return (
      <PromoterPage>
        <SkeletonBlock className="mb-6 h-24" />
        <SkeletonBlock className="h-64" />
      </PromoterPage>
    )
  }

  if (error && !booking) {
    return (
      <PromoterPage>
        <EditorialBackLink href="/promoter/bookings" label="BOOKINGS" />
        <EmptyBlock title={error} />
      </PromoterPage>
    )
  }

  if (!booking) return null

  const requiredMilestones = booking.milestones.filter((m) => m.status !== "SKIPPED")
  const completedCount = requiredMilestones.filter((m) => m.status === "COMPLETED").length
  const completionPercent = requiredMilestones.length > 0
    ? Math.round((completedCount / requiredMilestones.length) * 100)
    : 0

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/bookings" label="BOOKINGS" />

      {/* Header */}
      <div className="mb-8 border-b-2 border-black pb-4 sm:pb-6">
        <span className={STATUS_STYLE[booking.status]}>{STATUS_LABEL[booking.status]}</span>
        <h1 className="editorial-title mt-3 font-sans text-[1.65rem] font-black uppercase leading-none tracking-tight text-black sm:text-5xl">
          {booking.artistName ?? "Artista"}
        </h1>
        <p className="mt-3 flex flex-wrap items-center gap-1 font-mono text-xs uppercase tracking-widest text-black/60">
          {booking.venueId ? (
            <Link
              href={`/promoter/venues/${booking.venueId}`}
              className="inline-flex items-center gap-1 font-bold text-black underline underline-offset-2 hover:text-[#FF3B00]"
            >
              <Building2 className="h-3.5 w-3.5" />
              {booking.venueName}
            </Link>
          ) : (
            booking.venueName
          )}
          {" — "}{booking.venueCity} · {formatDate(booking.eventDate)}
        </p>
      </div>

      {booking.status === "CONFIRMED" && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-black bg-black p-5 text-white">
          <div>
            <p className="font-sans text-sm font-black uppercase tracking-tight">Hold confirmado — listo para producir</p>
            <p className="mt-1 font-mono text-[11px] text-white/60">Crea la producción con el artista y la fecha ya cargados.</p>
          </div>
          <button
            onClick={handleCreateProduction}
            disabled={creatingShow}
            className="inline-flex shrink-0 items-center justify-center gap-2 border-2 border-white bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
          >
            {creatingShow && <Loader2 className="h-4 w-4 animate-spin" />}
            Crear producción
          </button>
        </div>
      )}

      {error && (
        <p className="mb-4 border border-[#FF3B00] bg-white px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]">
          {error}
        </p>
      )}

      {/* Acciones */}
      {(booking.status === "HOLD_1" || booking.status === "HOLD_2") && (
        <div className="mb-8 flex flex-wrap gap-3">
          {PROMOTE_LABEL[booking.status] && (
            <button onClick={handlePromote} disabled={promoting} className={EDITORIAL_BTN_INVERSE}>
              {promoting && <Loader2 className="h-4 w-4 animate-spin" />}
              {PROMOTE_LABEL[booking.status]?.toUpperCase()}
            </button>
          )}
          <button onClick={() => setShowReschedule((v) => !v)} className={EDITORIAL_BTN}>
            Reprogramar
          </button>
          <button
            onClick={handleCancel}
            disabled={cancelling}
            className="inline-flex items-center justify-center gap-2 border-2 border-[#FF3B00] bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00] transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
          >
            {cancelling && <Loader2 className="h-4 w-4 animate-spin" />}
            Cancelar
          </button>
        </div>
      )}

      {showPromote && booking.status === "HOLD_1" && (
        <div className={`mb-8 p-5 ${EDITORIAL_CARD}`}>
          <label htmlFor="new-expiry" className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            La segunda opción caduca el
          </label>
          <div className="mt-1.5 flex gap-3">
            <input
              id="new-expiry"
              type="date"
              min={toDateInput(new Date())}
              value={newExpiry}
              onChange={(e) => setNewExpiry(e.target.value)}
              className={`flex-1 ${EDITORIAL_INPUT}`}
            />
            <button onClick={handlePromote} disabled={promoting || !newExpiry} className={EDITORIAL_BTN_INVERSE}>
              {promoting ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </div>
      )}

      {showReschedule && (
        <div className={`mb-8 p-5 ${EDITORIAL_CARD}`}>
          <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            Nueva fecha del evento
          </label>
          <div className="mt-1.5 flex gap-3">
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className={`flex-1 ${EDITORIAL_INPUT}`}
            />
            <button onClick={handleReschedule} disabled={rescheduling} className={EDITORIAL_BTN_INVERSE}>
              {rescheduling ? "Guardando…" : "Guardar"}
            </button>
          </div>
          <p className="mt-2 font-mono text-[11px] text-black/65">
            Los hitos completados no se ven afectados; los pendientes recalculan su fecha.
          </p>
        </div>
      )}

      {/* Hitos */}
      <section className="mb-10">
        <SectionHeading index="01" title="Hitos" note={`${completionPercent}% completado`} />
        <div className={`p-6 ${EDITORIAL_CARD}`}>
          <div className="mb-4 h-2 w-full overflow-hidden border border-black bg-white">
            <div
              className="h-full bg-black transition-all duration-500"
              style={{ width: `${completionPercent}%` }}
            />
          </div>

          {booking.milestones.length === 0 && (
            <p className="font-mono text-xs uppercase tracking-widest text-black/65">Sin hitos definidos.</p>
          )}

          <div className="space-y-2">
            {[...booking.milestones]
              .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
              .map((m) => (
                <div
                  key={m.milestoneId}
                  className={`flex items-center gap-3 border p-3 transition-colors ${
                    m.status !== "PENDING" ? "border-black/15 bg-[#F4F1EA]" : "border-black bg-white"
                  }`}
                >
                  <button
                    onClick={() => m.status === "PENDING" && handleCompleteMilestone(m.milestoneId)}
                    disabled={m.status !== "PENDING" || confirmingMilestone === m.milestoneId}
                    aria-label="Completar hito"
                    className="shrink-0 disabled:opacity-50"
                  >
                    {confirmingMilestone === m.milestoneId ? (
                      <Loader2 className="h-5 w-5 animate-spin text-black/60" />
                    ) : m.status === "COMPLETED" ? (
                      <CheckCircle2 className="h-5 w-5 text-black" />
                    ) : (
                      <Circle className="h-5 w-5 text-black/60 hover:text-[#FF3B00]" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold ${m.status !== "PENDING" ? "text-black/60 line-through" : "text-black"}`}>
                      {m.title}
                    </p>
                    <p className="font-mono text-[11px] uppercase tracking-widest text-black/65">
                      {formatDate(m.dueDate)}{m.status === "SKIPPED" ? " · omitido" : ""}
                    </p>
                  </div>
                  {m.status === "PENDING" && (
                    <button
                      onClick={() => handleSkipMilestone(m.milestoneId)}
                      disabled={confirmingMilestone === m.milestoneId}
                      className="shrink-0 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65 transition-colors hover:text-[#FF3B00]"
                    >
                      Omitir
                    </button>
                  )}
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* Day sheet */}
      <section>
        <SectionHeading index="02" title="Day sheet" />
        <div className={`p-6 ${EDITORIAL_CARD}`}>
          {!daySheetLoaded && (
            <button onClick={loadDaySheet} className={EDITORIAL_BTN}>
              Cargar
            </button>
          )}
          {daySheetLoaded && (
            <>
              <textarea
                value={daySheetText}
                onChange={(e) => setDaySheetText(e.target.value)}
                rows={8}
                className={EDITORIAL_INPUT}
              />
              <button onClick={handleSaveDaySheet} disabled={savingDaySheet} className={`mt-3 ${EDITORIAL_BTN_INVERSE}`}>
                {savingDaySheet ? "Guardando…" : "Guardar day sheet"}
              </button>
            </>
          )}
        </div>
      </section>
    </PromoterPage>
  )
}
