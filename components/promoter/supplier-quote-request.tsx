"use client"

import { useState } from "react"
import { Mail, Loader2 } from "lucide-react"
import { getShows } from "@/lib/api/show"
import type { ShowResponse } from "@/lib/api/types/show"
import { EDITORIAL_BTN } from "@/components/ui/editorial"
import type { SupplierResponse } from "@/lib/api/types/supplier"

function formatDate(iso: string | null): string {
  if (!iso) return "fecha por confirmar"
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })
}

/** Redacta el correo de petición de presupuesto con los datos del show elegido. */
export function buildQuoteMailto(supplier: SupplierResponse, show: ShowResponse | null, itemName?: string): string {
  const subject = show ? `Solicitud de presupuesto — ${show.name}` : "Solicitud de presupuesto"
  const lines = [
    `Hola${supplier.contactName ? ` ${supplier.contactName}` : ""},`,
    "",
    itemName
      ? `Nos gustaría pedir presupuesto de «${itemName}»${show ? " para el siguiente concierto" : ""}.`
      : `Nos gustaría pedir presupuesto de vuestros servicios${show ? " para el siguiente concierto" : ""}.`,
  ]
  if (show) {
    lines.push(
      "",
      `Concierto: ${show.name}`,
      `Fecha: ${formatDate(show.scheduledDate)}`,
    )
    if (show.venueBooking) {
      lines.push(
        `Sala: ${show.venueBooking.venueName}`,
        `Aforo: ${show.venueBooking.confirmedCapacity.toLocaleString("es-ES")} personas`,
      )
    }
  }
  lines.push("", "¿Podéis indicarnos disponibilidad, precio y plazo?", "", "Gracias.")
  return `mailto:${supplier.contactEmail ?? ""}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`
}

/**
 * Botón "pedir presupuesto": abre un selector con las producciones de la promotora y lanza el correo
 * ya redactado. Sin email de contacto queda desactivado.
 */
export function SupplierQuoteRequest({ supplier, itemName }: { supplier: SupplierResponse; itemName?: string }) {
  const [open, setOpen] = useState(false)
  const [shows, setShows] = useState<ShowResponse[] | null>(null)
  const [loading, setLoading] = useState(false)

  async function toggle() {
    const next = !open
    setOpen(next)
    if (next && shows === null) {
      setLoading(true)
      try {
        const all = await getShows()
        setShows(all.filter((s) => s.status !== "CANCELADO" && s.status !== "FINALIZADO" && s.status !== "LIQUIDADO"))
      } catch {
        setShows([])
      } finally {
        setLoading(false)
      }
    }
  }

  if (!supplier.contactEmail) {
    return (
      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/55" title="Sin email de contacto">
        Sin email
      </span>
    )
  }

  return (
    <span className="relative inline-block">
      <button type="button" onClick={toggle} className={`${EDITORIAL_BTN} !px-3 !py-1.5 !text-[11px]`}>
        <Mail className="h-3 w-3" />
        Pedir presupuesto
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-72 border-2 border-black bg-white p-3 shadow-none">
          <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
            {"// ¿Para qué producción?"}
          </p>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {!loading && (
            <ul className="max-h-56 space-y-1 overflow-y-auto">
              {(shows ?? []).map((s) => (
                <li key={s.id}>
                  <a
                    href={buildQuoteMailto(supplier, s, itemName)}
                    onClick={() => setOpen(false)}
                    className="block border border-black px-2 py-1.5 font-mono text-[11px] uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
                  >
                    {s.name}
                    <span className="block text-[11px] opacity-60">{formatDate(s.scheduledDate)}</span>
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={buildQuoteMailto(supplier, null, itemName)}
                  onClick={() => setOpen(false)}
                  className="block border border-dashed border-black px-2 py-1.5 font-mono text-[11px] uppercase tracking-widest text-black/70 transition-colors hover:bg-black hover:text-white"
                >
                  Sin producción concreta
                </a>
              </li>
            </ul>
          )}
        </div>
      )}
    </span>
  )
}
