"use client"

import { useState, useEffect, useCallback, type FormEvent } from "react"
import { allPages } from "@/lib/api/page"
import { inviteTastemaker, revokeTastemaker, listTastemakers, TASTEMAKER_TYPE_LABELS } from "@/lib/api/tastemaker"
import type { TastemakerResponse, TastemakerType, TastemakerStatus } from "@/lib/api/types/tastemaker"

function tastemakerStatusBadge(status: string) {
  const classes: Record<string, string> = {
    VERIFIED: "bg-black text-white",
    REVOKED:  "bg-gray-100 text-gray-500 line-through",
  }
  const labels: Record<string, string> = {
    VERIFIED: "Verificado",
    REVOKED:  "Revocado",
  }
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${classes[status] ?? "bg-gray-100 text-gray-500"}`}>
      {labels[status] ?? status}
    </span>
  )
}

const TASTEMAKER_TYPES: TastemakerType[] = ["PROMOTER", "LABEL", "JOURNALIST", "LOCAL_ARTIST", "MEDIA_OUTLET"]

/** Creadores: invitar y revocar. Sigue montada al cambiar de pestaña para no perder lo escrito. */
export function TastemakersTab({ active }: { active: boolean }) {
  const [tastemakers, setTastemakers] = useState<TastemakerResponse[]>([])
  const [tastemakerStatusFilter, setTastemakerStatusFilter] = useState<TastemakerStatus | "">("")
  const [tastemakersLoading, setTastemakersLoading] = useState(false)
  const [tastemakersError, setTastemakersError] = useState<string | null>(null)
  const [revokingTastemakerId, setRevokingTastemakerId] = useState<string | null>(null)
  const [inviteAccountId, setInviteAccountId] = useState("")
  const [inviteType, setInviteType] = useState<TastemakerType>("PROMOTER")
  const [inviteDisplayName, setInviteDisplayName] = useState("")
  const [inviteBio, setInviteBio] = useState("")
  const [inviting, setInviting] = useState(false)
  const [inviteError, setInviteError] = useState<string | null>(null)

  const fetchTastemakers = useCallback(async () => {
    setTastemakersLoading(true)
    setTastemakersError(null)
    try {
      const data = await allPages((page, size) =>
        listTastemakers({ status: tastemakerStatusFilter || undefined, page, size }))
      setTastemakers(data)
    } catch {
      setTastemakersError("Error al cargar los creadores")
    } finally {
      setTastemakersLoading(false)
    }
  }, [tastemakerStatusFilter])

  useEffect(() => {
    if (active) fetchTastemakers()
  }, [active, fetchTastemakers])

  async function handleInviteTastemaker(e: FormEvent) {
    e.preventDefault()
    if (!inviteAccountId.trim() || !inviteDisplayName.trim()) return
    setInviting(true)
    setInviteError(null)
    try {
      await inviteTastemaker({
        accountId: inviteAccountId.trim(),
        type: inviteType,
        displayName: inviteDisplayName.trim(),
        bio: inviteBio.trim() || undefined,
      })
      setInviteAccountId("")
      setInviteDisplayName("")
      setInviteBio("")
      await fetchTastemakers()
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : "Error al invitar al creador (¿cuenta ya invitada?)")
    } finally {
      setInviting(false)
    }
  }

  async function handleRevokeTastemaker(id: string) {
    if (!confirm("¿Revocar el acceso de creador de esta cuenta? Dejará de poder publicar recomendaciones.")) return
    setRevokingTastemakerId(id)
    try {
      await revokeTastemaker(id)
      await fetchTastemakers()
    } catch {
      alert("Error al revocar el acceso del creador")
    } finally {
      setRevokingTastemakerId(null)
    }
  }

  if (!active) return null

  return (
    <section>
      <p className="mb-6 text-sm text-gray-500">
        Cohorte cerrada por invitación: solo un admin puede dar de alta a un creador. Nace ya
        verificado — no existe registro abierto ni estado pendiente.
      </p>

      {/* Invitar creador */}
      <form
        onSubmit={handleInviteTastemaker}
        className="mb-8 flex flex-wrap items-end gap-3 rounded-2xl border border-gray-200 p-6"
      >
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">ID de cuenta</span>
          <input
            value={inviteAccountId}
            onChange={(e) => setInviteAccountId(e.target.value)}
            placeholder="UUID de la cuenta"
            required
            className="w-56 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-black focus:outline-none focus:border-black"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Tipo</span>
          <select
            value={inviteType}
            onChange={(e) => setInviteType(e.target.value as TastemakerType)}
            className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
          >
            {TASTEMAKER_TYPES.map((t) => (
              <option key={t} value={t}>{TASTEMAKER_TYPE_LABELS[t]}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Nombre visible</span>
          <input
            value={inviteDisplayName}
            onChange={(e) => setInviteDisplayName(e.target.value)}
            placeholder="Nombre público"
            required
            className="w-48 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-black focus:outline-none focus:border-black"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Bio (opcional)</span>
          <input
            value={inviteBio}
            onChange={(e) => setInviteBio(e.target.value)}
            placeholder="Breve descripción"
            className="w-56 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-black focus:outline-none focus:border-black"
          />
        </label>
        <button
          type="submit"
          disabled={inviting}
          className="rounded-full bg-black px-5 py-2 text-sm font-bold text-white hover:bg-gray-800 disabled:opacity-50 transition-opacity"
        >
          {inviting ? "Invitando…" : "Invitar creador"}
        </button>
        {inviteError && <p className="w-full text-xs font-semibold text-red-500">{inviteError}</p>}
      </form>

      {/* Filtro de estado */}
      <div className="mb-4 flex gap-2">
        {(["", "VERIFIED", "REVOKED"] as const).map((s) => (
          <button
            key={s || "all"}
            onClick={() => setTastemakerStatusFilter(s)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
              tastemakerStatusFilter === s ? "border-black bg-black text-white" : "border-gray-300 bg-white text-black hover:border-black"
            }`}
          >
            {s === "" ? "Todos" : s === "VERIFIED" ? "Verificados" : "Revocados"}
          </button>
        ))}
      </div>

      {tastemakersLoading && <p className="text-sm text-gray-500">Cargando…</p>}
      {tastemakersError && <p className="text-sm text-red-500">{tastemakersError}</p>}

      {!tastemakersLoading && !tastemakersError && (
        <div className="rounded-3xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Nombre</th>
                <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Tipo</th>
                <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Estado</th>
                <th className="px-5 py-3 text-right font-bold text-xs uppercase tracking-widest text-gray-500">Acción</th>
              </tr>
            </thead>
            <tbody>
              {tastemakers.map((t, i) => (
                <tr
                  key={t.id}
                  className={`${i % 2 === 0 ? "bg-white" : "bg-gray-50/50"} border-b border-gray-100 last:border-0`}
                >
                  <td className="px-5 py-4 font-semibold">
                    <a href={`/tastemakers/${t.id}`} className="hover:underline">{t.displayName}</a>
                  </td>
                  <td className="px-5 py-4 text-gray-500">{TASTEMAKER_TYPE_LABELS[t.type]}</td>
                  <td className="px-5 py-4">{tastemakerStatusBadge(t.status)}</td>
                  <td className="px-5 py-4 text-right">
                    {t.status === "VERIFIED" && (
                      <button
                        disabled={revokingTastemakerId === t.id}
                        onClick={() => handleRevokeTastemaker(t.id)}
                        className="rounded-full border border-gray-300 px-4 py-1.5 text-xs font-bold text-gray-700 hover:border-black hover:text-black disabled:opacity-50 transition-all"
                      >
                        {revokingTastemakerId === t.id ? "…" : "Revocar"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {tastemakers.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-sm text-gray-500">Sin creadores registrados</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
