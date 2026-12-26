"use client"

import { useState, useEffect, useCallback } from "react"
import { listPromoters, approvePromoter } from "@/lib/api/account"
import type { AdminAccount } from "@/lib/api/types/account"
import { totalPages } from "@/lib/api/page"
import { CITIES, Pager, STATUS_OPTIONS, statusBadge } from "./shared"

/** Promotoras: filtrar y aprobar altas. Sigue montada al cambiar de pestaña para no perder lo escrito. */
export function PromotersTab({ active }: { active: boolean }) {
  const [promoters, setPromoters] = useState<AdminAccount[]>([])
  const [promoPage, setPromoPage] = useState(0)
  const [promoPages, setPromoPages] = useState(1)
  const [promoStatus, setPromoStatus] = useState("")
  const [promoCity, setPromoCity] = useState("")
  const [promoLoading, setPromoLoading] = useState(false)
  const [promoError, setPromoError] = useState<string | null>(null)
  const [approvingId, setApprovingId] = useState<string | null>(null)

  const fetchPromoters = useCallback(async () => {
    setPromoLoading(true)
    setPromoError(null)
    try {
      const data = await listPromoters({ status: promoStatus, city: promoCity, page: promoPage })
      const pages = totalPages(data)
      setPromoters(data.content)
      setPromoPages(pages)
      // La última página puede quedarse vacía al aprobar o suspender con un filtro de estado
      if (promoPage >= pages) setPromoPage(pages - 1)
    } catch {
      setPromoError("Error al cargar promotoras")
    } finally {
      setPromoLoading(false)
    }
  }, [promoStatus, promoCity, promoPage])

  useEffect(() => {
    if (active) fetchPromoters()
  }, [active, fetchPromoters])

  async function handleApprove(id: string) {
    setApprovingId(id)
    try {
      await approvePromoter(id)
      await fetchPromoters()
    } catch {
      alert("Error al aprobar promotora")
    } finally {
      setApprovingId(null)
    }
  }

  if (!active) return null

  return (
    <section>
      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <select
          aria-label="Estado"
          value={promoStatus}
          onChange={e => { setPromoStatus(e.target.value); setPromoPage(0) }}
          className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
        >
          <option value="">Todos los estados</option>
          {STATUS_OPTIONS.filter(Boolean).map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Ciudad"
          value={promoCity}
          onChange={e => { setPromoCity(e.target.value); setPromoPage(0) }}
          className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
        >
          <option value="">Todas las ciudades</option>
          {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {promoLoading && (
        <p className="text-sm text-gray-500">Cargando…</p>
      )}
      {promoError && (
        <p className="text-sm text-red-500">{promoError}</p>
      )}

      {!promoLoading && !promoError && promoters.length === 0 && (
        <p className="text-sm text-gray-500">Sin resultados</p>
      )}

      {!promoLoading && promoters.length > 0 && (
        <div className="rounded-3xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Nombre</th>
                <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500 hidden md:table-cell">Email</th>
                <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500 hidden md:table-cell">Ciudad</th>
                <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Estado</th>
                <th className="px-5 py-3 text-right font-bold text-xs uppercase tracking-widest text-gray-500">Acción</th>
              </tr>
            </thead>
            <tbody>
              {promoters.map((p, i) => (
                <tr
                  key={p.id}
                  className={`${i % 2 === 0 ? "bg-white" : "bg-gray-50/50"} border-b border-gray-100 last:border-0`}
                >
                  <td className="px-5 py-4 font-semibold">{p.name}</td>
                  <td className="px-5 py-4 text-gray-500 hidden md:table-cell">{p.email}</td>
                  <td className="px-5 py-4 text-gray-500 hidden md:table-cell">{p.city}</td>
                  <td className="px-5 py-4">{statusBadge(p.status)}</td>
                  <td className="px-5 py-4 text-right">
                    {p.status === "PENDING" && (
                      <button
                        disabled={approvingId === p.id}
                        onClick={() => handleApprove(p.id)}
                        className="rounded-full bg-black px-4 py-1.5 text-xs font-bold text-white hover:bg-gray-800 disabled:opacity-50 transition-opacity"
                      >
                        {approvingId === p.id ? "Aprobando…" : "Aprobar"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={promoPage} pages={promoPages} disabled={promoLoading} onChange={setPromoPage} />
    </section>
  )
}
