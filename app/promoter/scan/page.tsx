"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import jsQR from "jsqr"
import { CheckCircle2, XCircle, AlertTriangle, Camera, KeyRound, Phone, Mail } from "lucide-react"
import { scanTicket } from "@/lib/api/ticket"
import { scanRejection, type ScanRejection } from "@/lib/tickets/status"
import { getShows } from "@/lib/api/show"
import type { ShowResponse } from "@/lib/api/types/show"
import { getEvent } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { getVenueProfile } from "@/lib/api/venue"
import type { VenueProfileResponse } from "@/lib/api/types/venue"
import { getMyArtists } from "@/lib/api/artist"
import { LiveAccessCounter } from "@/components/promoter/live-access-panel"
import { ApiError } from "@/lib/api/client"
import { toast } from "@/lib/toast"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EDITORIAL_INPUT,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
} from "@/components/ui/editorial"

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

type ScanKind = "success" | ScanRejection

interface ScanOutcome {
  kind: ScanKind
  ticketId: string
  message?: string
}

interface ScanLogEntry extends ScanOutcome {
  at: number
}

function extractTicketId(decodedText: string): string {
  const match = decodedText.match(UUID_RE)
  return match ? match[0] : decodedText.trim()
}

const OUTCOME_META: Record<ScanKind, { label: string; hint: string; ok: boolean; icon: typeof CheckCircle2 }> = {
  "success":      { label: "Entrada válida", hint: "Puede pasar.", ok: true, icon: CheckCircle2 },
  "already-used": { label: "Entrada ya usada", hint: "Esta entrada ya entró antes.", ok: false, icon: AlertTriangle },
  "not-found":    { label: "Entrada no encontrada", hint: "El código no existe o no es de ninguno de tus eventos.", ok: false, icon: XCircle },
  "cancelled":    { label: "Entrada cancelada", hint: "Ya no vale para entrar.", ok: false, icon: XCircle },
  "doors-closed": { label: "No es la hora", hint: "Se entra desde 6 horas antes del concierto hasta 8 después.", ok: false, icon: XCircle },
  "pending":      { label: "Entrada sin pagar", hint: "El pago no se ha completado.", ok: false, icon: XCircle },
  "error":        { label: "No se pudo comprobar", hint: "Inténtalo de nuevo.", ok: false, icon: XCircle },
}

/** Show que toca ahora: en directo primero; si no, el más cercano a esta hora entre los que están a la venta. */
function pickCurrent(shows: ShowResponse[], now: number): ShowResponse | null {
  const live = shows.find((s) => s.status === "EN_EJECUCION")
  if (live) return live
  const near = shows
    .filter((s) => s.scheduledDate)
    .map((s) => ({ s, d: Math.abs(new Date(s.scheduledDate as string).getTime() - now) }))
    .sort((a, b) => a.d - b.d)[0]
  return near ? near.s : shows[0] ?? null
}

const contactHref = (value: string) => (value.includes("@") ? `mailto:${value}` : `tel:${value.replace(/\s+/g, "")}`)

export default function EventModePage() {
  const [now] = useState(() => Date.now())
  const [candidates, setCandidates] = useState<ShowResponse[] | null>(null)
  const [showId, setShowId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getShows()
      .then((all) => {
        // Solo shows con ficha pública (hay entradas) y en venta o en directo.
        const open = all.filter((s) => s.linkedMarketplaceEventId && (s.status === "EN_VENTA" || s.status === "EN_EJECUCION"))
        setCandidates(open)
        const wanted = new URLSearchParams(window.location.search).get("eventId")
        const byEvent = wanted ? open.find((s) => s.linkedMarketplaceEventId === wanted) : null
        setShowId((byEvent ?? pickCurrent(open, now))?.id ?? null)
      })
      .catch(() => setError("No se pudieron cargar tus producciones. Inténtalo de nuevo."))
  }, [now])

  const show = candidates?.find((s) => s.id === showId) ?? null
  const eventId = show?.linkedMarketplaceEventId ?? null

  return (
    <PromoterPage>
      <EditorialPageTitle
        eyebrow="La noche del show"
        title="Modo evento"
        description="Aforo en directo, escáner de entradas y contactos clave en una sola pantalla."
        brand={false}
      />

      {error && <EmptyBlock title={error} />}
      {!error && candidates === null && <SkeletonBlock className="h-64" />}

      {candidates && candidates.length === 0 && (
        <EmptyBlock
          title="No hay ningún show con venta abierta"
          description="Cuando abras la venta de una producción podrás controlar aquí el acceso."
          action={{ label: "Ver producciones", href: "/promoter/productions" }}
        />
      )}

      {candidates && show && eventId && (
        <div className="mx-auto max-w-lg space-y-6">
          <section className={`${EDITORIAL_CARD} p-5`}>
            {candidates.length > 1 ? (
              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Show</span>
                <select
                  value={show.id}
                  onChange={(e) => setShowId(e.target.value)}
                  className="mt-1 w-full border border-black bg-white px-3 py-2 text-base font-bold text-black outline-none focus:bg-[#F4F1EA]"
                >
                  {candidates.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}{s.status === "EN_EJECUCION" ? " · en directo" : ""}</option>
                  ))}
                </select>
              </label>
            ) : (
              <h2 className="text-xl font-extrabold text-black">{show.name}</h2>
            )}
            <p className="mt-2 text-sm text-black/70">
              {show.scheduledDate &&
                new Date(show.scheduledDate).toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
              {show.venueBooking ? ` · ${show.venueBooking.venueName}` : ""}
            </p>
            <Link href={`/promoter/shows/${show.id}`} className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">
              Ver la producción
            </Link>
          </section>

          <ScannerBlock eventId={eventId} />
          <KeyContacts show={show} eventId={eventId} />
        </div>
      )}
    </PromoterPage>
  )
}

// ── Escáner + aforo ───────────────────────────────────────────────────────────

function ScannerBlock({ eventId }: { eventId: string }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const processingRef = useRef(false)

  const [cameraError, setCameraError] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null)
  const [manualId, setManualId] = useState("")
  const [scanCount, setScanCount] = useState(0)
  const [log, setLog] = useState<ScanLogEntry[]>([])

  const handleScan = useCallback(async (ticketId: string) => {
    if (processingRef.current) return
    processingRef.current = true
    let result: ScanOutcome
    try {
      await scanTicket(ticketId)
      result = { kind: "success", ticketId }
    } catch (e) {
      if (e instanceof ApiError) {
        result = { kind: scanRejection(e.status, e.code), ticketId, message: e.message }
      } else {
        result = { kind: "error", ticketId, message: "Error de red al escanear la entrada." }
      }
    }
    setOutcome(result)
    setLog((prev) => [{ ...result, at: Date.now() }, ...prev].slice(0, 6))
    setScanCount((n) => n + 1)
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(result.kind === "success" ? 60 : [80, 60, 80])
  }, [])

  // Cámara + bucle de decodificación
  useEffect(() => {
    let cancelled = false

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }
        tick()
      } catch {
        if (!cancelled) setCameraError("No se pudo acceder a la cámara. Usa el código manual.")
      }
    }

    function tick() {
      const video = videoRef.current
      const canvas = canvasRef.current
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        const ctx = canvas.getContext("2d")
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const code = jsQR(imageData.data, imageData.width, imageData.height)
          if (code && !processingRef.current) void handleScan(extractTicketId(code.data))
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    }

    void start()
    const video = videoRef.current
    return () => {
      cancelled = true
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      streamRef.current?.getTracks().forEach((t) => t.stop())
      if (video) video.srcObject = null
    }
  }, [handleScan])

  function reset() {
    setOutcome(null)
    processingRef.current = false
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault()
    const id = manualId.trim()
    if (!id) return
    setManualId("")
    void handleScan(id)
  }

  const meta = outcome ? OUTCOME_META[outcome.kind] : null
  const Icon = meta?.icon

  return (
    <>
      <section aria-label="Aforo en directo">
        <LiveAccessCounter eventId={eventId} refreshKey={scanCount} />
      </section>

      <section aria-label="Escáner de entradas">
        <div className={`relative aspect-square w-full overflow-hidden border-2 border-black bg-black`}>
          <video ref={videoRef} muted playsInline className="h-full w-full object-cover" />
          <canvas ref={canvasRef} className="hidden" />

          {!outcome && !cameraError && <div className="pointer-events-none absolute inset-10 border-4 border-white/70" />}

          {cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black p-6 text-center">
              <Camera className="h-8 w-8 text-white/70" />
              <p className="text-sm font-semibold text-white">{cameraError}</p>
            </div>
          )}

          {outcome && meta && Icon && (
            <div
              role="status"
              aria-live="assertive"
              className={`absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center ${
                meta.ok ? "bg-black text-white" : "bg-white text-black"
              }`}
            >
              <Icon className="h-16 w-16" aria-hidden />
              <p className="text-2xl font-extrabold">{meta.label}</p>
              <p className="text-sm">{outcome.kind === "error" && outcome.message ? outcome.message : meta.hint}</p>
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest opacity-70">ID {outcome.ticketId.substring(0, 8)}…</p>
              {!meta.ok && <span className="border-2 border-[#FF3B00] px-3 py-1 text-sm font-bold text-[#c42e00]">No dejar pasar</span>}
            </div>
          )}
        </div>

        {outcome && (
          <button onClick={reset} className={`${EDITORIAL_BTN_INVERSE} mt-4 w-full py-4 text-base`}>
            Escanear otra entrada
          </button>
        )}
      </section>

      <form onSubmit={handleManualSubmit} className={`${EDITORIAL_CARD} p-5`}>
        <label htmlFor="manual-ticket" className="flex items-center gap-1.5 text-sm font-bold text-black">
          <KeyRound className="h-4 w-4" aria-hidden /> Código manual
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="manual-ticket"
            value={manualId}
            onChange={(e) => setManualId(e.target.value)}
            placeholder="ID de la entrada"
            autoComplete="off"
            className={`${EDITORIAL_INPUT} flex-1 text-base`}
          />
          <button type="submit" disabled={!manualId.trim()} className={EDITORIAL_BTN}>Validar</button>
        </div>
      </form>

      {log.length > 0 && (
        <section aria-label="Últimas lecturas">
          <h2 className="mb-2 text-lg font-extrabold text-black">Últimas lecturas</h2>
          <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
            {log.map((l) => {
              const m = OUTCOME_META[l.kind]
              return (
                <li key={`${l.at}-${l.ticketId}`} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className={`text-sm font-bold ${m.ok ? "text-black" : "text-[#c42e00]"}`}>{m.label}</span>
                  <span className="font-mono text-xs text-black/65">
                    {new Date(l.at).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit" })} · {l.ticketId.substring(0, 8)}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </>
  )
}

// ── Contactos clave ───────────────────────────────────────────────────────────

interface Contact {
  key: string
  role: string
  name: string
  value: string
}

function KeyContacts({ show, eventId }: { show: ShowResponse; eventId: string }) {
  const [contacts, setContacts] = useState<Contact[] | null>(null)
  const venueId = show.venueBooking?.venueId ?? null

  useEffect(() => {
    let cancelled = false
    async function load() {
      const [profile, event, artists] = await Promise.allSettled([
        venueId ? getVenueProfile(venueId) : Promise.resolve(null),
        getEvent(eventId),
        getMyArtists(),
      ])
      if (cancelled) return
      const out: Contact[] = []

      const p = profile.status === "fulfilled" ? (profile.value as VenueProfileResponse | null) : null
      if (p?.contactPhone) out.push({ key: "venue-phone", role: "Sala", name: p.contactName || show.venueBooking?.venueName || "Sala", value: p.contactPhone })
      if (p?.contactEmail) out.push({ key: "venue-mail", role: "Sala", name: p.contactName || show.venueBooking?.venueName || "Sala", value: p.contactEmail })

      const ev = event.status === "fulfilled" ? (event.value as EventResponse) : null
      const mine = artists.status === "fulfilled" ? artists.value : []
      for (const a of ev?.artists ?? []) {
        const contact = mine.find((m) => m.id === a.id)?.contact
        if (contact) out.push({ key: `artist-${a.id}`, role: "Artista", name: a.name, value: contact })
      }
      setContacts(out)
    }
    void load().catch(() => { if (!cancelled) { setContacts([]); toast.error("No se pudieron cargar los contactos.") } })
    return () => { cancelled = true }
  }, [venueId, eventId, show.venueBooking?.venueName])

  return (
    <section aria-label="Contactos clave">
      <h2 className="mb-2 text-lg font-extrabold text-black">Contactos clave</h2>
      {contacts === null ? (
        <SkeletonBlock className="h-24" />
      ) : contacts.length === 0 ? (
        <p className={`${EDITORIAL_CARD} p-5 text-sm text-black/70`}>
          Aún no hay contactos guardados. Añade el teléfono de la sala en su ficha del Directorio y el contacto de cada artista en su ficha, y aparecerán aquí.
        </p>
      ) : (
        <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
          {contacts.map((c) => (
            <li key={c.key}>
              <a href={contactHref(c.value)} className="flex items-center justify-between gap-3 px-4 py-4 hover:bg-[#F4F1EA]">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">{c.role}</p>
                  <p className="truncate text-sm font-bold text-black">{c.name}</p>
                  <p className="truncate text-sm text-black/70">{c.value}</p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-black" aria-hidden>
                  {c.value.includes("@") ? <Mail className="h-5 w-5" /> : <Phone className="h-5 w-5" />}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
