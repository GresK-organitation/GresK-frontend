import Image from "next/image"
import type { EventResponse } from "@/lib/api/types/event"
import { localTime } from "@/lib/events/sheet"

/** Línea de corte de la entrada, con una muesca a cada lado. Va dentro de una caja con `border-2 border-black` sobre fondo crema. */
export function Perforation() {
  const notch = "absolute -top-[11px] h-5 w-3 border-2 border-black bg-[#F4F1EA]"
  return (
    <div aria-hidden className="relative border-t-2 border-dashed border-black">
      <span className={`${notch} -left-0.5 border-l-0`} />
      <span className={`${notch} -right-0.5 border-r-0`} />
    </div>
  )
}

function Datum({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 px-4 py-3 ${className}`}>
      <dt className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">{label}</dt>
      <dd className="mt-0.5 font-sans text-lg font-black uppercase leading-tight tracking-tight text-black [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" }).replace(/[.,]/g, "")

/** Cartel de la entrada, con el título encima. */
export function TicketPoster({
  event,
  label,
  heading: Heading = "h2",
  className = "min-h-52",
}: {
  event: EventResponse | null
  /** Etiqueta sobre el cartel: «Mañana», «Hoy · 21:00»… */
  label?: string | null
  heading?: "h1" | "h2"
  className?: string
}) {
  return (
    <div className={`relative flex flex-col justify-end overflow-hidden border-b-2 border-black bg-black ${className}`}>
      {event?.coverImageUrl && (
        <>
          <Image src={event.coverImageUrl} alt="" fill sizes="(max-width: 512px) 100vw, 512px" className="object-cover grayscale" />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/10" />
        </>
      )}
      {label && (
        <span className="absolute left-0 top-0 bg-[#FF3B00] px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-black">{label}</span>
      )}
      <Heading className="relative px-4 pb-4 pt-14 font-sans text-[32px]! font-black! uppercase leading-none! tracking-[-0.03em]! text-white [overflow-wrap:anywhere]">
        {event?.title ?? "Tu entrada"}
      </Heading>
    </div>
  )
}

/** Cuándo y dónde. */
export function TicketDetails({ event }: { event: EventResponse }) {
  const place = event.place ?? event.city
  return (
    <dl className="grid grid-cols-[3fr_2fr]">
      <Datum label="Fecha">{event.eventDate ? shortDate(event.eventDate) : "—"}</Datum>
      <Datum label="Hora" className="border-l border-black">{event.eventDate ? localTime(event.eventDate) : "—"}</Datum>
      <Datum label="Recinto" className="col-span-2 border-t border-black">
        {place ?? "—"}
        {event.place && event.city && <span className="block font-sans text-sm font-medium normal-case tracking-normal text-black/65">{event.city}</span>}
      </Datum>
    </dl>
  )
}
