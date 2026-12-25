import { Clock, MapPin, Zap, ShieldCheck, DoorOpen, Tag, Flame } from "lucide-react"
import { formatGenres } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { SectionHeading } from "@/components/ui/editorial"
import type { ReactNode } from "react"

export function OfferDetails({ event, discountPct, dateStr, timeStr }: {
  event: EventResponse
  discountPct: number
  dateStr: string
  timeStr: string
}) {
  return (
    <>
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
              event.discountedAmount != null
                ? `${discountPct}% más barato que en cualquier otra plataforma.`
                : "Precio directo sin intermediarios."
            }
          />
        </div>
      </section>
    </>
  )
}

function DetailItem({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="border border-black bg-white p-4 transition-colors hover:bg-[#F4F1EA]">
      <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
        {icon}
        {label}
      </div>
      <p className="mt-1 font-sans text-sm font-black uppercase text-black">{value}</p>
    </div>
  )
}

function TrustItem({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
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
