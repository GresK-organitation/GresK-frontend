"use client"

import { useState, type FormEvent } from "react"
import { revokeStamp } from "@/lib/api/passport"

/** Revocación de sellos del pasaporte. Sigue montada al cambiar de pestaña para no perder lo escrito. */
export function StampsTab({ active }: { active: boolean }) {
  const [stampId, setStampId] = useState("")
  const [reasonCode, setReasonCode] = useState("FRAUD")
  const [revokeDetail, setRevokeDetail] = useState("")
  const [revoking, setRevoking] = useState(false)
  const [revokeError, setRevokeError] = useState<string | null>(null)
  const [revokeSuccess, setRevokeSuccess] = useState(false)

  async function handleRevokeStamp(e: FormEvent) {
    e.preventDefault()
    if (!stampId.trim()) return
    setRevoking(true)
    setRevokeError(null)
    setRevokeSuccess(false)
    try {
      await revokeStamp(stampId.trim(), { reasonCode, detail: revokeDetail.trim() || undefined })
      setRevokeSuccess(true)
      setStampId("")
      setRevokeDetail("")
    } catch (e) {
      setRevokeError(e instanceof Error ? e.message : "Error al revocar el sello")
    } finally {
      setRevoking(false)
    }
  }

  if (!active) return null

  return (
    <section className="max-w-xl">
      <p className="mb-6 text-sm text-gray-500">
        Revoca manualmente un sello del Pasaporte Digital de un usuario (fraude, duplicado, error).
        Esta acción no se puede deshacer.
      </p>
      <form onSubmit={handleRevokeStamp} className="space-y-4 rounded-2xl border border-gray-200 p-6">
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
            ID del sello
          </span>
          <input
            value={stampId}
            onChange={(e) => setStampId(e.target.value)}
            placeholder="UUID del sello"
            className="w-full rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-black focus:outline-none focus:border-black"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
            Motivo
          </span>
          <select
            value={reasonCode}
            onChange={(e) => setReasonCode(e.target.value)}
            className="w-full rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
          >
            <option value="FRAUD">Fraude</option>
            <option value="DUPLICATE">Duplicado</option>
            <option value="USER_REQUEST">Solicitud del usuario</option>
            <option value="ADMIN_ERROR">Error administrativo</option>
            <option value="OTHER">Otro</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
            Detalle (opcional)
          </span>
          <textarea
            value={revokeDetail}
            onChange={(e) => setRevokeDetail(e.target.value)}
            rows={3}
            className="w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-black focus:outline-none focus:border-black"
          />
        </label>
        {revokeError && <p className="text-xs font-bold text-red-600">{revokeError}</p>}
        {revokeSuccess && <p className="text-xs font-bold text-black">Sello revocado correctamente.</p>}
        <button
          type="submit"
          disabled={revoking || !stampId.trim()}
          className="rounded-full bg-black px-6 py-2.5 text-sm font-bold uppercase tracking-widest text-white transition-all hover:bg-gray-800 disabled:opacity-50"
        >
          {revoking ? "Revocando…" : "Revocar sello"}
        </button>
      </form>
    </section>
  )
}
