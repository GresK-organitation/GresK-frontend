"use client"

import { useCallback, useEffect, useState } from "react"
import { getEvent, getEventSalesTimeline } from "@/lib/api/event"
import type { EventResponse, EventSalesTimeline } from "@/lib/api/types/event"
import { PriceControl } from "@/components/promoter/price-control"
import { EDITORIAL_BTN, EDITORIAL_CARD, SkeletonBlock } from "@/components/ui/editorial"

const TITLE = "font-sans text-lg font-black uppercase tracking-tight text-black"

/** Precio, descuento y ventas por precio, en la pestaña Ficha. `refreshKey` cambia cuando se guarda la producción. */
export function ShowPricing({ eventId, refreshKey }: { eventId: string; refreshKey: unknown }) {
  const [event, setEvent] = useState<EventResponse | null>(null)
  const [sales, setSales] = useState<EventSalesTimeline | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    return Promise.all([getEvent(eventId), getEventSalesTimeline(eventId)])
      .then(([e, s]) => { setEvent(e); setSales(s); setFailed(false) })
      .catch(() => setFailed(true))
  }, [eventId])

  useEffect(() => { void load() }, [load, refreshKey])

  if (failed && !event) {
    return (
      <div className={`mb-6 flex flex-wrap items-center justify-between gap-3 p-5 ${EDITORIAL_CARD}`}>
        <p className="text-sm text-black">No se pudo cargar el precio de este evento.</p>
        <button type="button" onClick={() => void load()} className={EDITORIAL_BTN}>Reintentar</button>
      </div>
    )
  }
  if (!event || !sales) return <SkeletonBlock className="mb-6 h-40" />

  const money = (n: number) => n.toLocaleString("es-ES", { style: "currency", currency: sales.currency })

  return (
    <>
      <section className={`mb-6 p-5 ${EDITORIAL_CARD}`}>
        <h2 className={`mb-4 ${TITLE}`}>Precio y descuento</h2>
        <PriceControl
          event={{ ...event, basePrice: event.amount, ticketsSold: sales.totalSold, revenue: sales.revenue }}
          onSaved={setEvent}
        />
      </section>
      {sales.prices.length > 0 && (
        <section className={`mb-6 p-5 ${EDITORIAL_CARD}`}>
          <h2 className={TITLE}>Ventas por precio</h2>
          <p className="mb-3 mt-1 text-sm text-black/80">Cada entrada conserva lo que se pagó por ella. Cambiar el precio no toca lo ya cobrado.</p>
          <table className="w-full text-sm text-black">
            <thead>
              <tr className="border-b border-black">
                <th scope="col" className="py-2 text-left">Desde</th>
                <th scope="col" className="py-2 text-right">Precio</th>
                <th scope="col" className="py-2 text-right">Entradas</th>
                <th scope="col" className="py-2 text-right">Cobrado</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {sales.prices.map((p) => (
                <tr key={p.price} className="border-b border-black/30">
                  <th scope="row" className="py-2 text-left font-sans font-semibold">
                    {new Date(`${p.firstSoldOn}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}
                  </th>
                  <td className="py-2 text-right">{money(p.price)}</td>
                  <td className="py-2 text-right">{p.sold.toLocaleString("es-ES")}</td>
                  <td className="py-2 text-right">{money(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="font-mono font-bold">
              <tr>
                <th scope="row" colSpan={2} className="pt-3 text-left font-sans">Total</th>
                <td className="pt-3 text-right">{sales.totalSold.toLocaleString("es-ES")}</td>
                <td className="pt-3 text-right">{money(sales.revenue)}</td>
              </tr>
            </tfoot>
          </table>
        </section>
      )}
    </>
  )
}
