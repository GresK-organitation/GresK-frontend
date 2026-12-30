"use client"

import { useState } from "react"
import Link from "next/link"
import { downloadTourBookPdf, getTourBook } from "@/lib/api/logistics"
import type { TourBookDay, TourBookTransport } from "@/lib/api/types/logistics"
import { useLoad } from "@/hooks/use-load"
import { DOCUMENT_LABELS } from "@/lib/promoter/documents"
import { formatDay, SEGMENT_LABELS, toMadridTime, type TourPlan } from "@/lib/promoter/tours"
import { errorMessage, toast } from "@/lib/toast"
import { EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import { TabHead } from "./parts"

const time = (instant: string) => toMadridTime(instant).slice(11)

/** El libro de gira tal como sale en el PDF, un bloque por concierto. */
export function TourBookTab({ plan }: { plan: TourPlan }) {
  const { tour } = plan
  // La clave cambia con lo que se guarda en las otras pestañas: el libro se compone en el servidor.
  const { data: book, error, loading, reload } = useLoad(JSON.stringify(plan), () => getTourBook(tour.id))
  const [downloading, setDownloading] = useState(false)

  async function download() {
    setDownloading(true)
    try {
      await downloadTourBookPdf(tour.id)
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo descargar el PDF"))
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section>
      <TabHead title="Libro de gira" description="Lo que cada persona necesita saber, concierto a concierto. Los viajes y hoteles de los días sin concierto están en sus pestañas.">
        <button type="button" onClick={download} disabled={downloading || tour.legs.length === 0} className={EDITORIAL_BTN_INVERSE}>
          {downloading ? "Preparando…" : "Descargar PDF"}
        </button>
      </TabHead>

      {loading && !book && <SkeletonBlock className="h-64" />}
      {error && (
        <div className="mb-4 flex flex-wrap items-center gap-3 border border-[#FF3B00] bg-white px-4 py-3 text-sm font-semibold text-[#c42e00]">
          {error.message}
          <button type="button" onClick={reload} className="text-black underline underline-offset-4">Reintentar</button>
        </div>
      )}

      {book && book.documentAlerts.length > 0 && (
        <div className="mb-5 border-2 border-[#FF3B00] bg-white p-4">
          <h3 className="text-sm! font-bold text-black">Documentos que caducan antes de que acabe la gira</h3>
          <ul className="mt-2 space-y-1 text-sm text-black/80">
            {book.documentAlerts.map((a) => (
              <li key={a.travelerName + a.documentType}>{a.travelerName}: {DOCUMENT_LABELS[a.documentType]}, {formatDay(a.expiryDate)}</li>
            ))}
          </ul>
        </div>
      )}

      {book && book.days.length === 0 && (
        <EmptyBlock title="Todavía no hay fechas" description="El libro tiene un bloque por concierto: elige las fechas de la gira." action={{ label: "Elegir fechas", href: "?tab=fechas" }} />
      )}
      {book && (
        <ol className="space-y-4">
          {book.days.map((day, i) => <Day key={`${day.date}-${i}`} day={day} bookingId={tour.legs[i]?.bookingId} />)}
        </ol>
      )}
    </section>
  )
}

/** Los días del libro van en el mismo orden que las fechas de la gira. */
function Day({ day, bookingId }: { day: TourBookDay; bookingId?: string }) {
  return (
    <li className={EDITORIAL_CARD}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 bg-black px-4 py-3 text-white">
        <h3 className="text-base! font-extrabold">{day.venueName}{day.venueCity && ` · ${day.venueCity}`}</h3>
        <p className="text-sm font-semibold text-white/80">{formatDay(day.date)}</p>
      </div>
      <div className="grid gap-5 p-4 md:grid-cols-3">
        <Block title="Horarios">
          {day.schedule.length > 0 ? (
            <ul className="space-y-1.5">
              {day.schedule.map((line, i) => (
                <li key={i} className="flex gap-3">
                  <span className="font-bold tabular-nums">{line.time.slice(0, 5)}</span>
                  <span>{line.label}{line.notes && <span className="block text-black/65">{line.notes}</span>}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-black/65">
              Sin horarios.{" "}
              {bookingId && <Link href={`/promoter/bookings/${bookingId}`} className="font-semibold text-black underline underline-offset-4">Hoja de ruta</Link>}
            </p>
          )}
        </Block>
        <Block title="Viajes">
          {day.transport.length > 0
            ? <ul className="space-y-3">{day.transport.map((trip, i) => <Trip key={i} trip={trip} />)}</ul>
            : <p className="text-black/65">Ese día no se viaja.</p>}
        </Block>
        <Block title="Hotel">
          {day.hotel
            ? <p className="font-semibold">{day.hotel.hotelName}{day.hotel.hotelAddress && <span className="block font-normal text-black/65">{day.hotel.hotelAddress}</span>}</p>
            : <p className="text-black/65">Sin hotel esa noche.</p>}
        </Block>
      </div>
    </li>
  )
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 text-sm text-black">
      <h4 className="mb-2 font-mono text-[11px]! font-bold uppercase tracking-widest text-black/65">{title}</h4>
      {children}
    </div>
  )
}

function Trip({ trip }: { trip: TourBookTransport }) {
  return (
    <li>
      <p className="font-semibold">
        {time(trip.departureAt)} {trip.departureLocation} → {trip.arrivalLocation}{trip.arrivalAt && ` ${time(trip.arrivalAt)}`}
      </p>
      <p className="text-black/65">{[SEGMENT_LABELS[trip.type], trip.carrierOrOperator, trip.segmentCode, trip.confirmationReference].filter(Boolean).join(" · ")}</p>
      {trip.travelerNames.length > 0 && <p className="text-black/65">{trip.travelerNames.join(", ")}</p>}
    </li>
  )
}
