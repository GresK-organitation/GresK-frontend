"use client"

import { useEffect, useState } from "react"
import { BellRing, Check, Loader2 } from "lucide-react"
import {
  type DocumentExpiryAlertResponse,
  type DocumentType,
  getDocumentExpiryAlerts,
  markDocumentExpiryAlertRead,
} from "@/lib/api/band-members"
import { ApiException } from "@/lib/api/client"
import { statusClasses } from "@/lib/status-colors"

const DOCUMENT_LABELS: Record<DocumentType, string> = {
  NATIONAL_ID: "DNI",
  PASSPORT: "Pasaporte",
  WORK_VISA: "Visado de trabajo",
  RESIDENCE_PERMIT: "Permiso de residencia",
}

function severity(dateIso: string): "success" | "warning" | "error" {
  const days = Math.ceil((new Date(dateIso).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  if (days < 0) return "error"
  if (days <= 30) return "warning"
  return "success"
}

export function DocumentExpiryAlerts() {
  const [alerts, setAlerts] = useState<DocumentExpiryAlertResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  function load() {
    setLoading(true)
    setError(null)
    getDocumentExpiryAlerts()
      .then((all) => setAlerts(all.filter((a) => !a.read)))
      .catch((e) => setError(e instanceof ApiException ? e.message : "No se pudieron cargar las alertas"))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  async function handleMarkRead(id: string) {
    setAlerts((prev) => prev.filter((a) => a.id !== id))
    try {
      await markDocumentExpiryAlertRead(id)
    } catch {
      load()
    }
  }

  return (
    <section className="border border-black bg-white p-5">
      <div className="mb-4 flex items-center gap-2">
        <BellRing className="h-4 w-4 text-black" />
        <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-black">Alertas de documentación</h3>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-black/65">
          <Loader2 className="h-4 w-4 animate-spin" />
          Cargando alertas…
        </div>
      )}

      {!loading && error && <p className="font-mono text-xs uppercase tracking-widest text-black/65">{error}</p>}

      {!loading && !error && alerts.length === 0 && (
        <p className="font-mono text-xs uppercase tracking-widest text-black/65">Sin alertas de documentación pendientes.</p>
      )}

      {!loading && !error && alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="flex flex-wrap items-center justify-between gap-2 border border-black/15 bg-[#F4F1EA] px-4 py-3"
            >
              <div className="text-xs text-black">
                <span className="font-bold text-black">{alert.artistName ?? "Artista"}</span>
                {alert.bandMemberName && <> · {alert.bandMemberName}</>}
                <span className="ml-1.5 text-black/65">
                  {DOCUMENT_LABELS[alert.documentType]} · caduca {alert.expiryDate}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest ${statusClasses(severity(alert.expiryDate)).badge}`}>
                  {severity(alert.expiryDate) === "error" ? "Caducado" : "Próximo a caducar"}
                </span>
                <button
                  onClick={() => handleMarkRead(alert.id)}
                  className="flex items-center gap-1 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
                >
                  <Check className="h-3 w-3" />
                  Leída
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
