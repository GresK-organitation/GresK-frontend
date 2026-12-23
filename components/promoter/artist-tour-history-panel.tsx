"use client"

import { useEffect, useState } from "react"
import { Info, Loader2 } from "lucide-react"
import { type TourHistoryEntry, getArtistTourHistory } from "@/lib/api/tour-history"
import { ApiException } from "@/lib/api/client"
import { editorialStatusBadge } from "@/components/ui/editorial"

function formatCurrency(amount: number | null, currency: string | null): string {
  if (amount === null || currency === null) return "—"
  return new Intl.NumberFormat("es-ES", { style: "currency", currency }).format(amount)
}

function contractStatusMeta(status: string): { label: string; severity: "success" | "neutral" } {
  if (status === "SIGNED") return { label: "Contrato firmado", severity: "success" }
  if (status === "NO_CONTRACT") return { label: "Sin contrato", severity: "neutral" }
  return { label: "Contrato sin firmar", severity: "neutral" }
}

export function ArtistTourHistoryPanel({ artistId }: { artistId: string }) {
  const [entries, setEntries] = useState<TourHistoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    getArtistTourHistory(artistId)
      .then(setEntries)
      .catch((e) => setError(e instanceof ApiException ? e.message : "No se pudo cargar el histórico"))
      .finally(() => setLoading(false))
  }, [artistId])

  return (
    <div className="space-y-4">
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
        Histórico de giras
      </p>

      {loading && (
        <div className="flex items-center gap-2 border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">
          <Loader2 className="h-4 w-4 animate-spin" />
          Cargando histórico…
        </div>
      )}

      {!loading && error && (
        <div className="border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">{error}</div>
      )}

      {!loading && !error && entries.length === 0 && (
        <div className="border border-dashed border-black/40 bg-white p-6 text-center font-mono text-xs uppercase tracking-widest text-black/65">
          Sin eventos pasados registrados todavía.
        </div>
      )}

      {!loading && !error && entries.length > 0 && (
        <>
          <div className="flex items-start gap-2 border border-black/30 bg-[#F4F1EA] p-3 font-mono text-[11px] text-black/60">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Los ingresos y el margen son estimaciones (lo pagado por las entradas, menos el caché) — no son cifras contables exactas.
          </div>

          <div className="overflow-x-auto border border-black bg-white">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-black font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                  <th className="px-3 py-2">Evento</th>
                  <th className="px-3 py-2">Fecha</th>
                  <th className="px-3 py-2">Aforo</th>
                  <th className="px-3 py-2">Ingresos (est.)</th>
                  <th className="px-3 py-2">Caché</th>
                  <th className="px-3 py-2">Margen (est.)</th>
                  <th className="px-3 py-2">Contrato</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const meta = contractStatusMeta(entry.contractStatus)
                  return (
                    <tr key={entry.eventId} className="border-b border-black/15 last:border-0">
                      <td className="px-3 py-2.5">
                        <p className="font-bold text-black">{entry.eventTitle}</p>
                        <p className="text-black/60">{entry.venue} · {entry.city}</p>
                      </td>
                      <td className="px-3 py-2.5 text-black/70">{entry.eventDate}</td>
                      <td className="px-3 py-2.5 text-black/70">{entry.ticketsSold} / {entry.capacity}</td>
                      <td className="px-3 py-2.5 font-bold text-black">
                        {formatCurrency(entry.grossRevenue, entry.revenueCurrency)}
                      </td>
                      <td className="px-3 py-2.5 text-black/70">
                        {formatCurrency(entry.feePaid, entry.feeCurrency)}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-black">
                        {formatCurrency(entry.estimatedMargin, entry.revenueCurrency)}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`${editorialStatusBadge(meta.severity)}`}>
                          {meta.label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
