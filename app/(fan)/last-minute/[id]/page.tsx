"use client"

import { useEffect, useState, Suspense } from "react"
import Image from "next/image"
import { useParams, useSearchParams } from "next/navigation"
import {
  Calendar,
  Clock,
  MapPin,
  Zap,
  Heart,
  Share2,
  Eye,
  ShieldCheck,
  DoorOpen,
  Timer,
  Tag,
  AlertTriangle,
  Flame,
} from "lucide-react"
import { getEvent, purchaseTicket, purchasedTicketHref, formatGenres } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { Navbar } from "@/components/navigation/navbar"
import { EditorialShell, EditorialBackLink, EmptyBlock, SectionHeading, EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"

// ── Page wrapper (Suspense required for useSearchParams en App Router) ─────

export default function LastMinuteDetailPageWrapper() {
  return (
    <Suspense
      fallback={
        <EditorialShell>
          <EmptyBlock title="[ CARGANDO… ]" />
        </EditorialShell>
      }
    >
      <LastMinuteDetailPage />
    </Suspense>
  )
}

function LastMinuteDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { isLoggedIn, role } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()

  // Atribución de recomendaciones de creadores (Tastemakers): si se llegó vía
  // un enlace de recomendación (?rec=<id>), se propaga hasta la compra.
  const recommendationId = searchParams.get("rec") ?? undefined

  const [event,     setEvent]     = useState<EventResponse | null>(null)
  const [loading,   setLoading]   = useState(true)
  const [liked,     setLiked]     = useState(false)
  const [buying,    setBuying]    = useState(false)
  const [buyError,  setBuyError]  = useState<string | null>(null)
  const [authWarn,  setAuthWarn]  = useState(false)

  async function handleBuy() {
    // No logueado → aviso
    if (!isLoggedIn || !role) {
      setAuthWarn(true)
      return
    }
    // Promotor / admin no puede comprar entradas
    if (role !== "user") {
      setBuyError("Solo los usuarios pueden comprar entradas.")
      return
    }
    if (!event) return
    setBuying(true)
    setBuyError(null)
    try {
      const ticket = await purchaseTicket(event.id, recommendationId)
      router.push(purchasedTicketHref(ticket))
    } catch (e) {
      setBuyError(e instanceof Error ? e.message : "Error al procesar la compra")
    } finally {
      setBuying(false)
    }
  }

  useEffect(() => {
    if (!id) return
    getEvent(id)
      .then(setEvent)
      .catch(() => setEvent(null))
      .finally(() => setLoading(false))
  }, [id])

  // Countdown hasta eventDate (flash deal expira cuando empieza el evento)
  const [timeLeft, setTimeLeft] = useState<{ h: number; m: number; s: number; expired: boolean }>({
    h: 0, m: 0, s: 0, expired: false,
  })

  useEffect(() => {
    if (!event?.eventDate) return
    const tick = () => {
      const diff = +new Date(event.eventDate) - Date.now()
      if (diff <= 0) { setTimeLeft({ h: 0, m: 0, s: 0, expired: true }); return }
      setTimeLeft({
        h: Math.floor(diff / 3_600_000),
        m: Math.floor((diff % 3_600_000) / 60_000),
        s: Math.floor((diff % 60_000) / 1000),
        expired: false,
      })
    }
    tick()
    const i = setInterval(tick, 1000)
    return () => clearInterval(i)
  }, [event])

  if (loading) {
    return (
      <EditorialShell>
        <EmptyBlock title="[ CARGANDO… ]" />
      </EditorialShell>
    )
  }

  if (!event) {
    return (
      <EditorialShell>
        <EditorialBackLink href="/feed" label="VOLVER AL INICIO" />
        <EmptyBlock title="[ OFERTA NO ENCONTRADA ]" />
      </EditorialShell>
    )
  }

  const hasDiscount = event.discountedAmount != null
  const originalPrice = event.amount ?? 0
  const flashPrice = event.discountedAmount ?? originalPrice
  const discountPct = hasDiscount
    ? Math.round(((originalPrice - flashPrice) / originalPrice) * 100)
    : 0
  const savings = originalPrice - flashPrice

  const soldPct =
    event.totalCapacity && event.availableCapacity != null
      ? ((event.totalCapacity - event.availableCapacity) / event.totalCapacity) * 100
      : 0
  const isCritical = (event.availableCapacity ?? 0) <= 15

  // Fecha legible
  const eventDateObj = event.eventDate ? new Date(event.eventDate) : null
  const dateStr = eventDateObj
    ? eventDateObj.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })
    : "—"
  const timeStr = eventDateObj
    ? eventDateObj.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })
    : "—"

  return (
    <div className="min-h-screen bg-[#F4F1EA]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 pt-24 pb-32 md:px-8">
        {/* Back */}
        <EditorialBackLink href="/feed" label="VOLVER AL INICIO" />

        {/* Flash deal banner */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-black bg-black p-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-[#FF3B00]">
              <Flame className="h-5 w-5 text-black" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">
                [ ÚLTIMA HORA · GRESK ]
              </p>
              <p className="font-sans text-sm font-black uppercase">Oferta relámpago exclusiva</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 border border-white px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
              <Zap className="h-3 w-3" />
              ENTREGA AL INSTANTE
            </span>
          </div>
        </div>

        {/* Hero */}
        <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          {/* Cover */}
          <div className="relative aspect-square w-full overflow-hidden border border-black bg-black/5">
            {event.coverImageUrl ? (
              <Image
                src={event.coverImageUrl}
                alt={event.title}
                fill sizes="(max-width: 1024px) 100vw, 512px"
                className="object-cover grayscale"
                preload
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-black/5">
                <p className="font-mono text-xs font-bold uppercase tracking-widest text-black/40">[ SIN IMAGEN ]</p>
              </div>
            )}

            {/* Discount badge */}
            {hasDiscount && (
              <div className="absolute left-0 top-0 flex flex-col items-center justify-center border-b border-r border-black bg-[#FF3B00] px-4 py-3">
                <span className="font-mono text-2xl font-black leading-none text-black">
                  -{discountPct}%
                </span>
                <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-black">
                  DESCUENTO
                </span>
              </div>
            )}

            {/* Actions */}
            <div className="absolute bottom-0 right-0 flex items-center">
              <button
                onClick={() => setLiked(!liked)}
                aria-label="Guardar"
                className="flex h-10 w-10 items-center justify-center border-l border-t border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
              >
                <Heart className={`h-4 w-4 ${liked ? "fill-[#FF3B00] text-[#FF3B00]" : ""}`} />
              </button>
              <button
                aria-label="Compartir"
                className="flex h-10 w-10 items-center justify-center border-l border-t border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>

            {/* Price badge */}
            <div className="absolute bottom-0 left-0 flex items-center gap-2 border-r border-t border-black bg-white px-3 py-2">
              {hasDiscount && (
                <span className="font-mono text-xs font-bold text-black/40 line-through">
                  {originalPrice.toFixed(2)}€
                </span>
              )}
              <span className="font-mono text-sm font-black text-black">{flashPrice.toFixed(2)}€</span>
            </div>
          </div>

          {/* Info */}
          <div className="flex flex-col">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-black/50">
              {"//"} ÚLTIMA HORA
            </p>
            <h1 className="mt-1 font-sans text-4xl font-black uppercase leading-[0.9] tracking-tight text-black md:text-5xl lg:text-6xl">
              {event.title}
            </h1>
            {event.place && (
              <p className="mt-4 font-mono text-sm font-bold uppercase tracking-widest text-black/60">{event.place}</p>
            )}
            <div className="mt-2 flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-widest text-black">
              <Calendar className="h-4 w-4" />
              <span>{dateStr} · {timeStr}</span>
            </div>

            {/* Chips */}
            <div className="mt-5 flex flex-wrap gap-2">
              {event.genres.length > 0 && (
                <Chip icon={<Tag className="h-3 w-3" />}>{formatGenres(event.genres)}</Chip>
              )}
              {event.artists[0] && (
                <Chip icon={<Eye className="h-3 w-3" />}>{event.artists[0].name}</Chip>
              )}
            </div>

            {/* Countdown */}
            <div className="mt-6 border-2 border-black bg-white p-5">
              <div className="flex items-center gap-2">
                <Timer className="h-4 w-4 text-[#FF3B00]" />
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black">
                  {timeLeft.expired ? "// EVENTO COMENZADO" : "// COMIENZA EN"}
                </p>
              </div>
              <div className="mt-3 flex items-end gap-2">
                <TimeBox value={timeLeft.h} label="Horas" />
                <span className="pb-5 font-mono text-3xl font-black text-black/30">:</span>
                <TimeBox value={timeLeft.m} label="Min" />
                <span className="pb-5 font-mono text-3xl font-black text-black/30">:</span>
                <TimeBox value={timeLeft.s} label="Seg" />
              </div>

              {/* Spots progress */}
              {event.totalCapacity != null && event.availableCapacity != null && (
                <div className="mt-5 space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-widest">
                    <span className={isCritical ? "text-[#FF3B00]" : "text-black/50"}>
                      {isCritical && <AlertTriangle className="mr-1 inline h-3 w-3" />}
                      {event.availableCapacity} plazas disponibles
                    </span>
                    <span className="text-black/50">{Math.round(soldPct)}% vendido</span>
                  </div>
                  <div className="relative h-2 w-full overflow-hidden border border-black bg-white">
                    <div
                      className={`absolute inset-y-0 left-0 transition-all ${isCritical ? "bg-[#FF3B00]" : "bg-black"}`}
                      style={{ width: `${soldPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Price + CTA */}
            <div className="mt-4 flex flex-col gap-4 border border-black bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                  {hasDiscount ? "PRECIO REBAJADO" : "PRECIO"}
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-black text-black">
                    {flashPrice.toFixed(2)}€
                  </span>
                  {hasDiscount && (
                    <span className="font-mono text-lg font-bold text-black/40 line-through">
                      {originalPrice.toFixed(2)}€
                    </span>
                  )}
                </div>
                {hasDiscount && savings > 0 && (
                  <p className="mt-0.5 font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]">
                    Ahorras {savings.toFixed(2)}€
                  </p>
                )}
              </div>
              <button
                onClick={handleBuy}
                disabled={buying || timeLeft.expired}
                className={`${EDITORIAL_BTN_INVERSE} shrink-0 px-8 py-4`}
              >
                {buying ? "[ PROCESANDO… ]" : timeLeft.expired ? "[ VENTA CERRADA ]" : "[ COMPRAR AHORA ]"}
                <Zap className="h-4 w-4" />
              </button>
            </div>

            {/* Aviso: no logueado */}
            {authWarn && (
              <div className="mt-3 flex items-start gap-3 border border-black bg-white p-4">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3B00]" />
                <div className="flex-1">
                  <p className="font-mono text-xs font-bold uppercase tracking-widest text-black">
                    Debes iniciar sesión o crear una cuenta para comprar tus entradas
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => { setAuthWarn(false); router.push("/") }}
                      className="border-2 border-black bg-black px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
                    >
                      [ INICIAR SESIÓN ]
                    </button>
                    <button
                      onClick={() => setAuthWarn(false)}
                      className="border-2 border-black bg-white px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
                    >
                      [ CANCELAR ]
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Error de compra */}
            {buyError && (
              <p className="mt-2 font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]">
                {buyError}
              </p>
            )}
          </div>
        </section>

        {/* Sobre el concierto */}
        <section className="mt-16 grid gap-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          {/* Descripción */}
          <div>
            <SectionHeading index="01" title="Sobre la noche" />
            <p className="font-sans text-base leading-relaxed text-black">
              {event.description ?? "Sin descripción disponible."}
            </p>
          </div>

          {/* Sidebar info práctica */}
          <aside className="space-y-3">
            <SectionHeading index="02" title="Detalles" />
            {event.street && event.city && (
              <DetailItem
                icon={<MapPin className="h-4 w-4" />}
                label="Dirección"
                value={`${event.street}, ${event.city}`}
              />
            )}
            <DetailItem
              icon={<DoorOpen className="h-4 w-4" />}
              label="Show"
              value={timeStr}
            />
            <DetailItem
              icon={<Clock className="h-4 w-4" />}
              label="Fecha"
              value={dateStr}
            />
            {event.genres.length > 0 && (
              <DetailItem
                icon={<Tag className="h-4 w-4" />}
                label="Género"
                value={formatGenres(event.genres, event.genres.length)}
              />
            )}
          </aside>
        </section>

        {/* Por qué confiar en el flash deal */}
        <section className="mt-16">
          <SectionHeading index="03" title="Por qué comprar aquí" />
          <div className="grid gap-3 sm:grid-cols-3">
            <TrustItem
              icon={<ShieldCheck className="h-5 w-5" />}
              title="Entrada verificada"
              description="GresK asegura que la entrada es oficial y no viene de reventa."
            />
            <TrustItem
              icon={<Zap className="h-5 w-5" />}
              title="Entrega al instante"
              description="Recibes tu entrada en la app GresK al momento del pago."
            />
            <TrustItem
              icon={<Flame className="h-5 w-5" />}
              title="Mejor precio"
              description={
                hasDiscount
                  ? `${discountPct}% más barato que en cualquier otra plataforma.`
                  : "Precio directo sin intermediarios."
              }
            />
          </div>
        </section>
      </main>
    </div>
  )
}

// ── Chip ────────────────────────────────────────────────────────────────────

function Chip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 border border-black bg-white px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
      {icon}
      {children}
    </span>
  )
}

// ── Time Box ─────────────────────────────────────────────────────────────────

function TimeBox({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex h-14 w-14 items-center justify-center bg-black font-mono text-2xl font-black tabular-nums text-white">
        {String(value).padStart(2, "0")}
      </div>
      <span className="mt-1 font-mono text-[9px] font-bold uppercase tracking-widest text-black/50">
        {label}
      </span>
    </div>
  )
}

// ── Detail Item ──────────────────────────────────────────────────────────────

function DetailItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="border border-black bg-white p-4 transition-colors hover:bg-[#F4F1EA]">
      <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
        {icon}
        {label}
      </div>
      <p className="mt-1 font-sans text-sm font-black uppercase text-black">{value}</p>
    </div>
  )
}

// ── Trust Item ───────────────────────────────────────────────────────────────

function TrustItem({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="border border-black bg-white p-5 transition-colors hover:bg-[#F4F1EA]">
      <div className="flex h-10 w-10 items-center justify-center bg-black text-white">
        {icon}
      </div>
      <p className="mt-3 font-sans text-sm font-black uppercase text-black">{title}</p>
      <p className="mt-1 font-mono text-[11px] leading-relaxed text-black/60">{description}</p>
    </div>
  )
}
