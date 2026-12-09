"use client"

import { useState, useEffect, Suspense } from "react"
import Image from "next/image"
import Link from "next/link"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import {
  ArrowRight,
  Calendar,
  Clock,
  MapPin,
  Users,
  Tag,
  Building2,
  Heart,
  Share2,
  Star,
  ChevronDown,
  Zap,
  CheckCircle,
  AlertCircle,
  ListMusic,
  ArrowUp,
  Sparkle,
} from "lucide-react"
import { MOCK_EVENTS } from "@/lib/mock-data"
import { Navbar } from "@/components/dashboard/navbar"
import { EditorialShell, EditorialBackLink, EmptyBlock, SectionHeading, EDITORIAL_BTN, EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"
import { useAuth } from "@/lib/auth-context"
import {
  getEvent,
  purchaseTicket,
  formatGenres,
  type TicketPurchaseResponse,
  type EventResponse,
} from "@/lib/api/events"
import { getEventReviews, type ReviewResponse } from "@/lib/api/reviews"
import { ReviewHighlightCard } from "@/components/tendencias/review-highlight-card"
import {
  getSetlist,
  proposeSong,
  upvoteSong,
  confirmSetlist,
  type SetlistResponse,
} from "@/lib/api/setlists"
import { redeemEarlyAccess } from "@/lib/api/passport"
import { ApiException } from "@/lib/api/client"

// ── UUID detection ────────────────────────────────────────────────────────────

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const NUMERIC_RE = /^\d+$/

// ── Helpers de formato ────────────────────────────────────────────────────────

const ES_MONTHS = ["ENE","FEB","MAR","ABR","MAY","JUN","JUL","AGO","SEP","OCT","NOV","DIC"]

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  return `${String(d.getUTCDate()).padStart(2,"0")} ${ES_MONTHS[d.getUTCMonth()]}`
}

function fmtTime(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  return `${String(d.getUTCHours()).padStart(2,"0")}:${String(d.getUTCMinutes()).padStart(2,"0")}`
}

function fmtPrice(amount: number | null | undefined, currency: string | null | undefined): string {
  if (amount == null) return "—"
  return `${amount}${currency === "EUR" ? "€" : (currency ?? "")}`
}

// ── Page ──────────────────────────────────────────────────────────────────────

// ── Page wrapper (Suspense required for useSearchParams en App Router) ─────

export default function EventDetailPageWrapper() {
  return (
    <Suspense
      fallback={
        <EditorialShell>
          <EmptyBlock title="[ CARGANDO EVENTO… ]" />
        </EditorialShell>
      }
    >
      <EventDetailPage />
    </Suspense>
  )
}

function EventDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { isLoggedIn, role } = useAuth()

  // Atribución de recomendaciones de creadores (Tastemakers): si se llegó vía
  // un enlace de recomendación (?rec=<id>), se propaga hasta la compra.
  const recommendationId = searchParams.get("rec") ?? undefined

  // Tratar como backend cualquier ID que no sea numérico puro (UUIDs y slugs tipo "event-seed-1")
  const isUuid = typeof id === "string" && !NUMERIC_RE.test(id)

  // Backend event state (only used when id is a UUID)
  const [backendEvent, setBackendEvent] = useState<EventResponse | null>(null)
  const [loadingEvent, setLoadingEvent] = useState(isUuid)

  // Reviews (loaded from API for UUID events)
  const [apiReviews, setApiReviews] = useState<ReviewResponse[]>([])

  // Setlist colaborativo (loaded from API for UUID events)
  const [setlist, setSetlist] = useState<SetlistResponse | null>(null)
  const [setlistError, setSetlistError] = useState<string | null>(null)
  const [songArtist, setSongArtist] = useState("")
  const [songTrack, setSongTrack] = useState("")
  const [proposing, setProposing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [votingSongId, setVotingSongId] = useState<string | null>(null)

  // UI state
  const [liked, setLiked] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [showAllReviews, setShowAllReviews] = useState(false)

  // Purchase state
  const [purchaseState, setPurchaseState] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [purchasedTicket, setPurchasedTicket] = useState<TicketPurchaseResponse | null>(null)
  const [purchaseError, setPurchaseError] = useState<string | null>(null)

  // Early Access (Pasaporte Digital)
  const [earlyAccessHidden, setEarlyAccessHidden] = useState(false)
  const [earlyAccessState, setEarlyAccessState] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [earlyAccessMessage, setEarlyAccessMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!isUuid) return
    getEvent(id)
      .then(setBackendEvent)
      .catch(() => setBackendEvent(null))
      .finally(() => setLoadingEvent(false))
    getEventReviews(id)
      .then(setApiReviews)
      .catch(() => setApiReviews([]))
    getSetlist(id)
      .then(setSetlist)
      .catch(() => setSetlist(null))
  }, [id, isUuid])

  // Resolve mock event for numeric IDs
  const mockEvent = isUuid ? null : MOCK_EVENTS.find((e) => e.id === Number(id))

  // Loading state for backend events
  if (isUuid && loadingEvent) {
    return (
      <EditorialShell>
        <EmptyBlock title="[ CARGANDO EVENTO… ]" />
      </EditorialShell>
    )
  }

  // Not found
  if ((isUuid && !backendEvent) || (!isUuid && !mockEvent)) {
    return (
      <EditorialShell>
        <EditorialBackLink href="/feed" label="VOLVER AL FEED" />
        <EmptyBlock title="[ EVENTO NO ENCONTRADO ]" />
      </EditorialShell>
    )
  }

  // ── Normalise display data ────────────────────────────────────────────────

  const displayId    = isUuid ? id : String(mockEvent!.id)
  const title        = isUuid ? backendEvent!.title         : mockEvent!.title
  const venue        = isUuid ? (backendEvent!.place ?? backendEvent!.city ?? "—") : mockEvent!.venue
  const date         = isUuid ? fmtDate(backendEvent!.eventDate) : mockEvent!.date
  const time         = isUuid ? fmtTime(backendEvent!.eventDate) : mockEvent!.time
  const isFlashDeal   = isUuid && backendEvent!.flashDealApplied === true
  const originalPrice = isUuid ? fmtPrice(backendEvent!.amount, backendEvent!.currency) : null
  const priceDisplay  = isUuid
    ? fmtPrice(
        backendEvent!.discountedAmount ?? backendEvent!.amount,
        backendEvent!.currency,
      )
    : mockEvent!.price
  const imageUrl     = isUuid ? (backendEvent!.coverImageUrl ?? "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&q=80") : mockEvent!.imageUrl
  const genre        = isUuid ? (formatGenres(backendEvent!.genres, backendEvent!.genres.length) || "—") : mockEvent!.genre
  const description  = isUuid ? null : mockEvent!.description
  const address      = isUuid ? (backendEvent!.street ?? "—") : mockEvent!.address
  const capacity     = isUuid
    ? `${backendEvent!.availableCapacity ?? "—"} / ${backendEvent!.totalCapacity ?? "—"}`
    : mockEvent!.capacity

  // Reviews: real API for UUID events, empty for mock numeric events
  const reviews = apiReviews
  const avgRating = reviews.length > 0
    ? reviews.reduce((a, r) => a + r.overallRating, 0) / reviews.length
    : 0

  // ── Purchase handler ──────────────────────────────────────────────────────

  async function handleBuy() {
    if (!isLoggedIn) {
      setPurchaseError("Inicia sesión para comprar entradas.")
      return
    }
    if (role !== "user") {
      setPurchaseError("Solo los usuarios pueden comprar tickets.")
      return
    }
    setPurchaseState("loading")
    setPurchaseError(null)
    try {
      const ticket = await purchaseTicket(displayId, recommendationId)
      setPurchasedTicket(ticket)
      setPurchaseState("success")
      // Redirigir a la página del QR, pasando el eventId para cargar datos del evento
      router.push(`/tickets/${ticket.id}?eventId=${ticket.eventId}`)
    } catch (e: any) {
      setPurchaseError(e?.message ?? "Error inesperado al procesar el pago.")
      setPurchaseState("error")
    }
  }

  // ── Early Access handler ──────────────────────────────────────────────────

  async function handleRedeemEarlyAccess() {
    if (!isLoggedIn) {
      setEarlyAccessState("error")
      setEarlyAccessMessage("Inicia sesión para canjear el acceso anticipado.")
      return
    }
    setEarlyAccessState("loading")
    setEarlyAccessMessage(null)
    try {
      await redeemEarlyAccess(displayId)
      setEarlyAccessState("success")
      setEarlyAccessMessage("¡Acceso anticipado canjeado!")
    } catch (e) {
      if (e instanceof ApiException) {
        if (e.status === 404) {
          setEarlyAccessHidden(true)
          return
        }
        if (e.status === 403) {
          setEarlyAccessMessage(e.message || "Necesitas un nivel de pasaporte superior para canjear este acceso.")
        } else if (e.status === 409) {
          setEarlyAccessMessage("Ya has canjeado el acceso anticipado para este evento.")
        } else if (e.status === 422) {
          setEarlyAccessMessage("El cupo de acceso anticipado se ha agotado.")
        } else {
          setEarlyAccessMessage(e.message || "No se pudo canjear el acceso anticipado.")
        }
      } else {
        setEarlyAccessMessage("No se pudo canjear el acceso anticipado.")
      }
      setEarlyAccessState("error")
    }
  }

  // ── Setlist handlers ──────────────────────────────────────────────────────

  async function handleProposeSong(e: React.FormEvent) {
    e.preventDefault()
    if (!songArtist.trim() || !songTrack.trim()) return
    setProposing(true)
    setSetlistError(null)
    try {
      const updated = await proposeSong(displayId, {
        artist: songArtist.trim(),
        track: songTrack.trim(),
      })
      setSetlist(updated)
      setSongArtist("")
      setSongTrack("")
    } catch (err: unknown) {
      setSetlistError(err instanceof Error ? err.message : "No se pudo proponer la canción.")
    } finally {
      setProposing(false)
    }
  }

  async function handleUpvote(songId: string) {
    setVotingSongId(songId)
    setSetlistError(null)
    try {
      const updated = await upvoteSong(displayId, songId)
      setSetlist(updated)
    } catch (err: unknown) {
      setSetlistError(err instanceof Error ? err.message : "No se pudo votar la canción.")
    } finally {
      setVotingSongId(null)
    }
  }

  async function handleConfirmSetlist() {
    setConfirming(true)
    setSetlistError(null)
    try {
      const updated = await confirmSetlist(displayId)
      setSetlist(updated)
    } catch (err: unknown) {
      setSetlistError(err instanceof Error ? err.message : "No se pudo confirmar el setlist.")
    } finally {
      setConfirming(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#F4F1EA]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 pt-24 pb-32 md:px-8">
        {/* Back */}
        <EditorialBackLink href="/feed" label="VOLVER AL FEED" />

        {/* Hero */}
        <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          {/* Cover */}
          <div className="relative aspect-square w-full overflow-hidden border border-black bg-black/5">
            <Image src={imageUrl} alt={title} fill className="object-cover grayscale" priority />
            <span className="absolute left-0 top-0 bg-[#FF3B00] px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
              {genre.split("/")[0].trim()}
            </span>
            <div className="absolute bottom-0 right-0 flex items-center">
              <button
                onClick={() => setLiked(!liked)}
                aria-label="Guardar"
                className="flex h-10 w-10 items-center justify-center border-l border-t border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
              >
                <Heart className={`h-4 w-4 transition-all ${liked ? "fill-[#FF3B00] text-[#FF3B00]" : ""}`} />
              </button>
              <button
                aria-label="Compartir"
                className="flex h-10 w-10 items-center justify-center border-l border-t border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Info */}
          <div className="flex flex-col">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-black/50">{"//"} EVENTO</p>
            <h1 className="mt-1 font-sans text-4xl font-black uppercase leading-[0.9] tracking-tight text-black md:text-5xl lg:text-6xl">
              {title}
            </h1>
            <p className="mt-4 font-mono text-sm font-bold uppercase tracking-widest text-black/60">{venue}</p>
            <div className="mt-2 flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-widest text-black">
              <Calendar className="h-4 w-4" />
              <span>{date} · {time}</span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <Chip icon={<Tag className="h-3 w-3" />}>{genre}</Chip>
              <Chip icon={<MapPin className="h-3 w-3" />}>{venue.split(",")[0]}</Chip>
              {reviews.length > 0 && (
                <Chip icon={<Star className="h-3 w-3 fill-[#FF3B00] text-[#FF3B00]" />}>
                  {avgRating.toFixed(1)} · {reviews.length} reviews
                </Chip>
              )}
            </div>

            {/* Flash Deal banner */}
            {isFlashDeal && (
              <div className="mt-6 flex items-center gap-3 border border-black bg-black px-5 py-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#FF3B00]">
                  <Zap className="h-4 w-4 text-black" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">
                    [ FLASH DEAL ACTIVO ]
                  </p>
                  <p className="font-sans text-sm font-bold text-white">
                    Descuento por tiempo limitado — ¡no lo dejes escapar!
                  </p>
                </div>
              </div>
            )}

            {/* Price + Buy */}
            <div className="mt-4 flex flex-col gap-4 border border-black bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">PRECIO</p>
                {isFlashDeal && originalPrice ? (
                  <div className="mt-1 flex items-baseline gap-2">
                    <p className="font-mono text-3xl font-black text-black">{priceDisplay}</p>
                    <p className="font-mono text-lg font-bold text-black/40 line-through">{originalPrice}</p>
                  </div>
                ) : (
                  <p className="mt-1 font-mono text-3xl font-black text-black">{priceDisplay}</p>
                )}
                <p className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                  Venta oficial. Sin sorpresas de última hora.
                </p>
              </div>
              <button
                onClick={handleBuy}
                disabled={purchaseState === "loading" || purchaseState === "success"}
                className={`${EDITORIAL_BTN_INVERSE} shrink-0 px-8 py-4 disabled:cursor-not-allowed`}
              >
                {purchaseState === "loading"
                  ? "[ PROCESANDO… ]"
                  : purchaseState === "success"
                  ? "[ ¡COMPRADO! ]"
                  : "[ COMPRAR ]"}
                {purchaseState !== "loading" && <Zap className="h-4 w-4" />}
              </button>
            </div>

            {/* Purchase feedback */}
            {purchaseState === "success" && purchasedTicket && (
              <div className="mt-4 flex items-start gap-3 border border-black bg-white p-5">
                <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF3B00]" />
                <div>
                  <p className="font-sans text-sm font-black uppercase text-black">¡Tu entrada está lista!</p>
                  <p className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                    Ticket ID: {purchasedTicket.id.substring(0, 8)}…
                  </p>
                  <Link
                    href="/my-events"
                    className="mt-2 inline-flex items-center gap-1 font-mono text-xs font-bold uppercase tracking-widest text-black hover:text-[#FF3B00]"
                  >
                    [ VER MIS ENTRADAS <ArrowRight className="h-3 w-3" /> ]
                  </Link>
                </div>
              </div>
            )}

            {(purchaseState === "error" || (!isLoggedIn && purchaseError)) && purchaseError && (
              <div className="mt-4 flex items-start gap-3 border border-black bg-white p-5">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF3B00]" />
                <p className="font-mono text-xs font-bold uppercase tracking-widest text-black">{purchaseError}</p>
              </div>
            )}

            {/* Early Access (Pasaporte Digital) */}
            {isUuid && !earlyAccessHidden && (
              <div className="mt-4 flex flex-col gap-3 border border-dashed border-black bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">
                    <Sparkle className="h-3 w-3" /> {"//"} PASAPORTE DIGITAL
                  </p>
                  <p className="mt-1 font-sans text-sm font-bold text-black">Acceso anticipado para fans con nivel</p>
                  {earlyAccessMessage && (
                    <p className="mt-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">{earlyAccessMessage}</p>
                  )}
                </div>
                <button
                  onClick={handleRedeemEarlyAccess}
                  disabled={earlyAccessState === "loading" || earlyAccessState === "success"}
                  className={`${EDITORIAL_BTN} shrink-0`}
                >
                  {earlyAccessState === "loading"
                    ? "[ CANJEANDO… ]"
                    : earlyAccessState === "success"
                    ? "[ ¡CANJEADO! ]"
                    : "[ CANJEAR EARLY ACCESS ]"}
                </button>
              </div>
            )}

            <p className="mt-4 font-mono text-[11px] leading-relaxed text-black/60">
              <span className="font-bold text-black">GRESK</span> protege a fans y artistas de la reventa ilegal.
              Tus entradas se guardan de forma segura en la app.
            </p>
          </div>
        </section>

        {/* Descripción */}
        {description && (
          <section className="mt-16">
            <SectionHeading index="01" title="Información" />
            <div className="max-w-3xl">
              <p className={`font-sans text-base leading-relaxed text-black ${expanded ? "" : "line-clamp-4"}`}>
                {description}
              </p>
              <button
                onClick={() => setExpanded(!expanded)}
                className="mt-3 flex items-center gap-1 font-mono text-xs font-bold uppercase tracking-widest text-black hover:text-[#FF3B00]"
              >
                {expanded ? "[ LEER MENOS ]" : "[ LEER MÁS ]"}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
              </button>
            </div>
          </section>
        )}

        {/* Detalles */}
        <section className="mt-12">
          <SectionHeading index="02" title="Detalles" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <DetailItem icon={<Clock className="h-4 w-4" />} label="Hora" value={time} />
            <DetailItem icon={<MapPin className="h-4 w-4" />} label="Dirección" value={address} />
            <DetailItem icon={<Tag className="h-4 w-4" />} label="Género" value={genre} />
            <DetailItem icon={<Users className="h-4 w-4" />} label="Aforo" value={capacity} />
            <DetailItem icon={<Building2 className="h-4 w-4" />} label="Sala" value={venue} />
            <DetailItem icon={<Calendar className="h-4 w-4" />} label="Fecha" value={date} />
          </div>
        </section>

        {/* Setlist colaborativo */}
        {isUuid && setlist && (
          <section className="mt-16">
            <div className="mb-6 flex items-end justify-between gap-4 border-b-2 border-black pb-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-black/50">{"//"} COMUNIDAD</p>
                <h2 className="mt-1 flex items-center gap-2 font-sans text-2xl font-black uppercase tracking-tight text-black">
                  <ListMusic className="h-5 w-5" />
                  <span><span className="text-[#FF3B00]">03</span> / Setlist colaborativo</span>
                </h2>
              </div>
              <span
                className={`px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest ${
                  setlist.status === "CONFIRMED"
                    ? "bg-black text-white"
                    : "border border-black bg-white text-black"
                }`}
              >
                {setlist.status === "CONFIRMED" ? "CONFIRMADO" : "BORRADOR"}
              </span>
            </div>

            {setlist.songs.length === 0 ? (
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-black/50">
                Aún no hay canciones propuestas. ¡Sé el primero en proponer una!
              </p>
            ) : (
              <ul className="space-y-2">
                {setlist.songs.map((s) => (
                  <li
                    key={s.songId}
                    className="flex items-center justify-between gap-3 border border-black bg-white p-4 transition-colors hover:bg-[#F4F1EA]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-sans text-sm font-black uppercase text-black">{s.track}</p>
                      <p className="truncate font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                        {s.artist} · propuesta por {s.proposedBy}
                      </p>
                    </div>
                    <button
                      onClick={() => handleUpvote(s.songId)}
                      disabled={
                        s.upvotedByCurrentUser ||
                        setlist.status === "CONFIRMED" ||
                        votingSongId === s.songId ||
                        !isLoggedIn
                      }
                      aria-label="Votar canción"
                      className="flex shrink-0 items-center gap-1.5 border border-black px-3 py-1.5 font-mono text-xs font-bold text-black transition-colors hover:bg-black hover:text-white disabled:opacity-50"
                    >
                      <ArrowUp className={`h-3.5 w-3.5 ${s.upvotedByCurrentUser ? "text-[#FF3B00]" : ""}`} />
                      {s.upvotes}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {setlist.status === "DRAFT" && (
              <form
                onSubmit={handleProposeSong}
                className="mt-5 flex flex-col gap-3 border border-black bg-white p-5 sm:flex-row sm:items-end"
              >
                <div className="flex-1">
                  <label className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                    Artista
                  </label>
                  <input
                    value={songArtist}
                    onChange={(e) => setSongArtist(e.target.value)}
                    placeholder="Nombre del artista"
                    className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                  />
                </div>
                <div className="flex-1">
                  <label className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                    Canción
                  </label>
                  <input
                    value={songTrack}
                    onChange={(e) => setSongTrack(e.target.value)}
                    placeholder="Título de la canción"
                    className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={proposing || !isLoggedIn || !songArtist.trim() || !songTrack.trim()}
                  className={`${EDITORIAL_BTN_INVERSE} shrink-0`}
                >
                  {proposing ? "[ PROPONIENDO… ]" : "[ PROPONER ]"}
                </button>
              </form>
            )}

            {!isLoggedIn && setlist.status === "DRAFT" && (
              <p className="mt-2 font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                Inicia sesión para proponer o votar canciones
              </p>
            )}

            {setlistError && (
              <p className="mt-3 font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">{setlistError}</p>
            )}

            {role === "promoter" && setlist.status === "DRAFT" && (
              <button
                onClick={handleConfirmSetlist}
                disabled={confirming || setlist.songs.length === 0}
                className={`${EDITORIAL_BTN} mt-4`}
              >
                {confirming ? "[ CONFIRMANDO… ]" : "[ CONFIRMAR SETLIST ]"}
              </button>
            )}
          </section>
        )}

        {/* Reviews */}
        {reviews.length > 0 && (
          <section className="mt-16">
            <div className="mb-6 flex items-end justify-between gap-4 border-b-2 border-black pb-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-black/50">{"//"} COMUNIDAD</p>
                <h2 className="mt-1 font-sans text-2xl font-black uppercase tracking-tight text-black">
                  <span className="text-[#FF3B00]">04</span> / Lo que dicen los fans
                </h2>
              </div>
              <div className="flex items-center gap-2 border border-black bg-white px-3 py-2">
                <Star className="h-4 w-4 fill-[#FF3B00] text-[#FF3B00]" />
                <span className="font-mono text-lg font-black text-black">{avgRating.toFixed(1)}</span>
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">/ 5 · {reviews.length} reviews</span>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {(showAllReviews ? reviews : reviews.slice(0, 4)).map((r) => (
                <ReviewHighlightCard key={r.reviewId} review={r} isLoggedIn={isLoggedIn} />
              ))}
            </div>
            {reviews.length > 4 && (
              <div className="mt-6 flex justify-center">
                <button
                  onClick={() => setShowAllReviews(!showAllReviews)}
                  className={EDITORIAL_BTN}
                >
                  {showAllReviews ? "[ VER MENOS ]" : `[ VER TODAS (${reviews.length}) ]`}
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAllReviews ? "rotate-180" : ""}`} />
                </button>
              </div>
            )}
          </section>
        )}

        {/* Aviso legal */}
        <section className="mt-12 border border-black bg-white p-5">
          <p className="font-mono text-[11px] leading-relaxed text-black/70">
            <span className="font-bold uppercase tracking-widest text-black">{"//"} AVISO · </span>
            Para mayores de 18 años (necesario traer DNI). El acceso podrá denegarse si no se
            cumplen las condiciones de entrada.
          </p>
        </section>
      </main>
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Chip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 border border-black bg-white px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
      {icon}{children}
    </span>
  )
}

function DetailItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="border border-black bg-white p-4 transition-colors hover:bg-[#F4F1EA]">
      <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
        {icon}{label}
      </div>
      <p className="mt-1 font-sans text-sm font-black uppercase text-black">{value}</p>
    </div>
  )
}

