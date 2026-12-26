"use client"

import { useId, useState } from "react"
import { removeDiscount, setDiscount } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { errorMessage, toast } from "@/lib/toast"
import {
  hoursBefore,
  isValidDiscount,
  parseAmount,
  percentFromPrice,
  priceFromPercent,
  suggestedPrice,
  toInput,
} from "@/lib/promoter/discount"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, editorialTabClass } from "@/components/ui/editorial"

/** Lo que necesita el control, venga del listado de producciones o de la ficha del evento. */
export interface PricedEvent {
  id: string
  status: string
  eventDate: string | null
  currency?: string
  basePrice: number
  totalCapacity: number
  ticketsSold: number
  revenue: number
  flashDealEnabled?: boolean | null
  flashDealApplied?: boolean | null
  flashDealPrice?: number | null
  flashDealHoursThreshold?: number | null
  flashDealDiscountPercent?: number | null
  flashDealDurationHours?: number | null
  flashDealEndsAt?: string | null
}

/** Campos de precio de la respuesta del backend, para refrescar el evento sin volver a pedirlo. */
export function pricingFrom(e: EventResponse) {
  return {
    status: e.status,
    price: e.discountedAmount ?? e.amount,
    basePrice: e.amount,
    flashDealEnabled: e.flashDealEnabled,
    flashDealApplied: e.flashDealApplied,
    flashDealPrice: e.flashDealPrice,
    flashDealHoursThreshold: e.flashDealHoursThreshold,
    flashDealDiscountPercent: e.flashDealDiscountPercent,
    flashDealDurationHours: e.flashDealDurationHours,
    flashDealEndsAt: e.flashDealEndsAt,
  }
}

const QUICK_PERCENTS = [10, 20, 30, 50]
const DURATIONS: { hours: number | null; label: string }[] = [
  { hours: null, label: "Sin límite" },
  { hours: 24, label: "24 h" },
  { hours: 48, label: "48 h" },
]
const STARTS = [72, 48, 24, 6]
const LABEL = "mb-2 block font-mono text-[11px] font-bold uppercase tracking-widest text-black/70"
const BIG_INPUT = "h-16 w-full min-w-0 bg-transparent text-center font-mono font-black text-black outline-none"

const formatMoney = (n: number, currency = "EUR") =>
  n.toLocaleString("es-ES", { style: "currency", currency, minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })
const formatMoment = (d: Date) =>
  d.toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })

export function PriceControl({ event, onSaved }: { event: PricedEvent; onSaved: (e: EventResponse) => void }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [now] = useState(() => Date.now())
  const panelId = useId()

  const money = (n: number) => formatMoney(n, event.currency)
  const base = event.basePrice
  const target = event.flashDealEnabled
    ? event.flashDealPrice ?? priceFromPercent(base, event.flashDealDiscountPercent ?? 0)
    : null
  const active = target != null && !!event.flashDealApplied
  const draft = event.status === "DRAFT"
  const finished = ["FINISHED", "COMPLETED", "CANCELLED"].includes(event.status)
  const started = event.eventDate != null && new Date(event.eventDate).getTime() <= now
  const soldOut = event.totalCapacity > 0 && event.ticketsSold >= event.totalCapacity
  const editable = base > 0 && !finished && !started && !soldOut

  let note: string | null = null
  if (finished || started) note = null
  else if (soldOut) note = "Entradas agotadas."
  else if (active) note = event.flashDealEndsAt
    ? `Rebaja activa. Vuelve a ${money(base)} el ${formatMoment(new Date(event.flashDealEndsAt))}.`
    : "Rebaja activa hasta que la quites."
  else if (target != null && event.flashDealHoursThreshold != null && event.eventDate)
    note = `Programado: baja a ${money(target)} el ${formatMoment(hoursBefore(event.eventDate, event.flashDealHoursThreshold))}.`
  else if (target != null) note = event.flashDealDurationHours
    ? `Preparado: la venta abrirá a ${money(target)} las primeras ${event.flashDealDurationHours} h.`
    : `Preparado: la venta abrirá a ${money(target)}.`
  else if (draft) note = "Aún no está a la venta. Puedes dejar el descuento preparado."

  async function restore() {
    setBusy(true)
    try {
      onSaved(await removeDiscount(event.id))
      setOpen(false)
      toast.success(active ? `La entrada vuelve a ${money(base)}.` : "Descuento quitado.")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo quitar el descuento."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono text-2xl font-black leading-none text-black">{money(active ? target : base)}</span>
        {active && (
          <>
            <span className="font-mono text-sm text-black/65 line-through">{money(base)}</span>
            <span className="bg-[#FF3B00] px-2 py-1 font-mono text-xs font-bold text-black">−{Math.round(percentFromPrice(base, target))} %</span>
          </>
        )}
        {editable && (
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={panelId} className={`min-h-11 ${EDITORIAL_BTN_INVERSE}`}>
            Aplicar descuento
          </button>
        )}
        {target != null && !finished && !started && (
          <button type="button" onClick={restore} disabled={busy} className={`min-h-11 ${EDITORIAL_BTN}`}>
            {active ? `Volver a ${money(base)}` : "Quitar descuento"}
          </button>
        )}
      </div>
      {note && <p className="mt-2 text-sm text-black/80">{note}</p>}
      {open && editable && (
        <DiscountPanel
          id={panelId}
          event={event}
          current={active ? target : base}
          initial={target ?? suggestedPrice(base)}
          money={money}
          now={now}
          onClose={() => setOpen(false)}
          onSaved={(e) => { onSaved(e); setOpen(false) }}
        />
      )}
    </div>
  )
}

function DiscountPanel({ id, event, current, initial, money, now, onClose, onSaved }: {
  id: string
  event: PricedEvent
  current: number
  initial: number
  money: (n: number) => string
  now: number
  onClose: () => void
  onSaved: (e: EventResponse) => void
}) {
  const base = event.basePrice
  const draft = event.status === "DRAFT"
  // Solo se ofrecen inicios que aún no han pasado: los demás serían una rebaja inmediata disfrazada.
  const starts = event.eventDate ? STARTS.filter((h) => hoursBefore(event.eventDate!, h).getTime() > now) : []

  const [later, setLater] = useState(false)
  const [priceText, setPriceText] = useState(toInput(initial))
  const [percentText, setPercentText] = useState(toInput(percentFromPrice(base, initial)))
  const [duration, setDuration] = useState<number | null>(null)
  const [start, setStart] = useState(starts.includes(48) ? 48 : starts[0])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const price = parseAmount(priceText)
  const valid = isValidDiscount(base, price)
  const left = Math.max(0, event.totalCapacity - event.ticketsSold)

  function changePrice(text: string) {
    setPriceText(text)
    const p = parseAmount(text)
    setPercentText(p >= 0 && p <= base ? toInput(percentFromPrice(base, p)) : "")
  }
  function changePercent(text: string) {
    setPercentText(text)
    const p = parseAmount(text)
    setPriceText(p >= 0 && p <= 100 ? toInput(priceFromPercent(base, p)) : "")
  }
  function step(delta: number) {
    const next = (Number.isNaN(price) ? base : price) + delta
    if (next > 0 && next <= base) changePrice(toInput(next))
  }

  async function save() {
    if (!valid) return
    setSaving(true)
    setError(null)
    try {
      const saved = await setDiscount(event.id, {
        price: Math.round(price * 100) / 100,
        startsHoursBefore: later ? start : null,
        durationHours: later ? null : duration,
      })
      toast.success(later || draft ? "Descuento guardado." : `La entrada ya cuesta ${money(price)}.`)
      onSaved(saved)
    } catch (e) {
      setError(errorMessage(e, "No se pudo guardar el descuento."))
    } finally {
      setSaving(false)
    }
  }

  const whenNote = later && event.eventDate
    ? `Empezará el ${formatMoment(hoursBefore(event.eventDate, start))}. Hasta entonces, a ${money(base)}.`
    : draft
      ? duration ? `La venta abrirá a este precio. ${duration} h después vuelve sola a ${money(base)}.` : "La venta abrirá a este precio y durará hasta que lo quites."
      : duration ? `Se aplica al momento. En ${duration} h vuelve sola a ${money(base)}.` : "Se aplica al momento y dura hasta que la quites."

  return (
    <section id={id} aria-label="Aplicar descuento" className="mt-4 grid border-2 border-black md:grid-cols-2">
      <div className="space-y-5 bg-white p-4">
        {starts.length > 0 && (
          <div className="grid grid-cols-2">
            <button type="button" aria-pressed={!later} onClick={() => setLater(false)} className={`min-h-11 ${editorialTabClass(!later)}`}>
              {draft ? "Al abrir la venta" : "Rebajar ahora"}
            </button>
            <button type="button" aria-pressed={later} onClick={() => setLater(true)} className={`min-h-11 ${editorialTabClass(later)}`}>
              Programar
            </button>
          </div>
        )}

        <div>
          <div className="flex flex-wrap gap-3">
            <div className="min-w-0 flex-[2_1_220px]">
              <label htmlFor={`${id}-price`} className={LABEL}>Nuevo precio</label>
              <div className="flex items-center border-2 border-black focus-within:bg-[#F4F1EA]">
                <button type="button" aria-label="Bajar un euro" onClick={() => step(-1)} className="h-16 w-12 shrink-0 border-r-2 border-black text-2xl font-bold hover:bg-black hover:text-white">−</button>
                <input id={`${id}-price`} inputMode="decimal" autoComplete="off" value={priceText} onChange={(e) => changePrice(e.target.value)} className={`${BIG_INPUT} text-3xl`} />
                <span className="pr-3 font-mono text-xl font-bold" aria-hidden>€</span>
                <button type="button" aria-label="Subir un euro" onClick={() => step(1)} className="h-16 w-12 shrink-0 border-l-2 border-black text-2xl font-bold hover:bg-black hover:text-white">+</button>
              </div>
            </div>
            <div className="min-w-0 flex-[1_1_120px]">
              <label htmlFor={`${id}-percent`} className={LABEL}>Descuento</label>
              <div className="flex items-center border-2 border-black focus-within:bg-[#F4F1EA]">
                <input id={`${id}-percent`} inputMode="decimal" autoComplete="off" value={percentText} onChange={(e) => changePercent(e.target.value)} className={`${BIG_INPUT} text-2xl`} />
                <span className="pr-3 font-mono text-xl font-bold" aria-hidden>%</span>
              </div>
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {QUICK_PERCENTS.map((p) => (
              <button key={p} type="button" onClick={() => changePercent(String(p))} className={`min-h-11 ${editorialTabClass(price === priceFromPercent(base, p))}`}>
                −{p} %
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className={LABEL}>{later ? "Cuándo empieza" : "Cuánto dura"}</span>
          <div className="flex flex-wrap gap-2">
            {later
              ? starts.map((h) => (
                  <button key={h} type="button" aria-pressed={start === h} onClick={() => setStart(h)} className={`min-h-11 ${editorialTabClass(start === h)}`}>{h} h antes</button>
                ))
              : DURATIONS.map((d) => (
                  <button key={d.label} type="button" aria-pressed={duration === d.hours} onClick={() => setDuration(d.hours)} className={`min-h-11 ${editorialTabClass(duration === d.hours)}`}>{d.label}</button>
                ))}
          </div>
          <p className="mt-2.5 text-sm text-black/80">{whenNote}</p>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t-2 border-black bg-[#F4F1EA] p-4 md:border-l-2 md:border-t-0">
        <div className="bg-black p-4 text-white">
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-white/75">Así lo verá el público</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-3">
            <span className="font-mono text-4xl font-black leading-none">{valid ? money(price) : "—"}</span>
            {valid && (
              <>
                <span className="font-mono text-lg text-white/75 line-through">{money(base)}</span>
                <span className="bg-[#FF3B00] px-2 py-1 font-mono text-sm font-bold text-black">−{Math.round(percentFromPrice(base, price))} %</span>
              </>
            )}
          </div>
        </div>
        <dl className="divide-y divide-black text-sm text-black">
          <Row label="Ya cobrado, no cambia" value={money(event.revenue)} />
          <Row label="Entradas por vender" value={left.toLocaleString("es-ES")} />
          <Row label="Si se venden todas a este precio" value={valid ? `+${money(left * price)}` : "—"} />
        </dl>
        <div className="mt-auto space-y-2">
          {!valid && <p className="text-sm font-semibold text-black">El precio tiene que ser mayor que 0 € y menor que {money(base)}.</p>}
          {valid && !later && !draft && price === current && <p className="text-sm text-black/80">Es el precio actual: solo cambiará cuánto dura.</p>}
          {error && <p role="alert" className="text-sm font-semibold text-black">[ ! ] {error}</p>}
          <button
            type="button"
            onClick={save}
            disabled={!valid || saving}
            className="min-h-12 w-full border-2 border-black bg-[#FF3B00] px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white disabled:border-black/40 disabled:bg-black/10 disabled:text-black/60"
          >
            {saving ? "Guardando…" : !valid ? "Aplicar descuento" : later ? `Programar a ${money(price)}` : draft ? `Preparar a ${money(price)}` : `Bajar a ${money(price)} ahora`}
          </button>
          <button type="button" onClick={onClose} className={`min-h-11 w-full ${EDITORIAL_BTN}`}>Cancelar</button>
        </div>
      </div>
    </section>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt>{label}</dt>
      <dd className="whitespace-nowrap font-mono font-bold">{value}</dd>
    </div>
  )
}
