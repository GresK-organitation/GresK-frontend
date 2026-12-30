"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { getUnassigned, notifyUnassignedChanged } from "@/lib/api/overview"
import type { UnassignedQueue } from "@/lib/api/types/overview"
import { linkEmail } from "@/lib/api/email"
import { linkContract } from "@/lib/api/contract"
import { errorMessage, toast } from "@/lib/toast"
import { EDITORIAL_BTN } from "@/components/ui/editorial"

/** Ventana para vincular a esta producción emails o contratos que estaban "Sin asignar". */
export function LinkPicker({
  kind,
  showId,
  onClose,
  onLinked,
}: {
  kind: "emails" | "contracts"
  showId: string
  onClose: () => void
  onLinked: () => void
}) {
  const [queue, setQueue] = useState<UnassignedQueue | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    getUnassigned().then(setQueue).catch((e) => setError(errorMessage(e, "No se pudo cargar la lista.")))
  }, [])

  async function link(id: string) {
    setBusyId(id)
    try {
      if (kind === "emails") await linkEmail(id, { showId })
      else await linkContract(id, { showId })
      toast.success("Vinculado a esta producción.")
      onLinked()
      notifyUnassignedChanged()
      setQueue((q) => q && (kind === "emails"
        ? { ...q, emails: q.emails.filter((e) => e.id !== id), emailCount: q.emailCount - 1 }
        : { ...q, contracts: q.contracts.filter((c) => c.id !== id), contractCount: q.contractCount - 1 }))
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo vincular."))
    } finally {
      setBusyId(null)
    }
  }

  const rows = queue
    ? kind === "emails"
      ? queue.emails.map((e) => ({ id: e.id, title: e.subject || "(sin asunto)", detail: e.fromName || e.fromAddress }))
      : queue.contracts.map((c) => ({ id: c.id, title: c.referenceNumber, detail: c.partyBName ?? "Sin contraparte" }))
    : []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" role="dialog" aria-modal="true">
      <div className="flex max-h-[80vh] w-full max-w-xl flex-col border-2 border-black bg-white">
        <div className="flex items-center justify-between border-b-2 border-black p-4">
          <h2 className="text-xl font-extrabold text-black">
            {kind === "emails" ? "Vincular emails sin asignar" : "Vincular contratos sin asignar"}
          </h2>
          <button onClick={onClose} aria-label="Cerrar" className="flex h-8 w-8 items-center justify-center border-2 border-black hover:bg-black hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto">
          {error && <p className="p-4 text-sm font-semibold text-[#c42e00]">{error}</p>}
          {!error && !queue && <p className="p-4 text-sm text-black/65">Cargando…</p>}
          {queue && rows.length === 0 && (
            <p className="p-6 text-center text-sm text-black/65">No queda nada sin asignar.</p>
          )}
          <ul className="divide-y divide-black/15">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-black">{r.title}</p>
                  <p className="truncate text-xs text-black/65">{r.detail}</p>
                </div>
                <button onClick={() => link(r.id)} disabled={busyId === r.id} className={`${EDITORIAL_BTN} shrink-0 px-3 py-1.5`}>
                  Vincular aquí
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
