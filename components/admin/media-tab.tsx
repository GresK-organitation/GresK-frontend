"use client"

import { useState, useEffect, useCallback, type FormEvent } from "react"
import { listFeedSources, createFeedSource, approveFeedSource, rejectFeedSource, getChronicles, hideChronicle } from "@/lib/api/trends"
import type { FeedSource, Chronicle } from "@/lib/api/types/trends"

function feedSourceStatusBadge(status: string) {
  const classes: Record<string, string> = {
    PENDING_APPROVAL: "bg-gray-100 text-gray-600",
    APPROVED:         "bg-black text-white",
    REJECTED:         "bg-gray-100 text-gray-500 line-through",
  }
  const labels: Record<string, string> = {
    PENDING_APPROVAL: "Pendiente",
    APPROVED:         "Aprobado",
    REJECTED:         "Rechazado",
  }
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${classes[status] ?? "bg-gray-100 text-gray-500"}`}>
      {labels[status] ?? status}
    </span>
  )
}

/** Medios que alimentan Tendencias y sus crónicas publicadas. Sigue montada al cambiar de pestaña para no perder lo escrito. */
export function MediaTab({ active }: { active: boolean }) {
  const [feedSources, setFeedSources] = useState<FeedSource[]>([])
  const [feedLoading, setFeedLoading] = useState(false)
  const [feedError, setFeedError] = useState<string | null>(null)
  const [reviewingSourceId, setReviewingSourceId] = useState<string | null>(null)
  const [newSourceName, setNewSourceName] = useState("")
  const [newSourceFeedUrl, setNewSourceFeedUrl] = useState("")
  const [newSourceUrl, setNewSourceUrl] = useState("")
  const [creatingSource, setCreatingSource] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [chronicles, setChronicles] = useState<Chronicle[]>([])
  const [hidingId, setHidingId] = useState<string | null>(null)

  const fetchFeedSources = useCallback(async () => {
    setFeedLoading(true)
    setFeedError(null)
    try {
      const [sources, chroniclesRes] = await Promise.all([
        listFeedSources(),
        getChronicles({ page: 0, size: 50 }),
      ])
      setFeedSources(sources)
      setChronicles(chroniclesRes.content)
    } catch {
      setFeedError("Error al cargar los medios")
    } finally {
      setFeedLoading(false)
    }
  }, [])

  useEffect(() => {
    if (active) fetchFeedSources()
  }, [active, fetchFeedSources])

  async function handleCreateSource(e: FormEvent) {
    e.preventDefault()
    setCreatingSource(true)
    setCreateError(null)
    try {
      await createFeedSource({
        name: newSourceName,
        feedUrl: newSourceFeedUrl,
        sourceUrl: newSourceUrl || undefined,
      })
      setNewSourceName("")
      setNewSourceFeedUrl("")
      setNewSourceUrl("")
      await fetchFeedSources()
    } catch {
      setCreateError("Error al añadir el medio (¿ya existe?)")
    } finally {
      setCreatingSource(false)
    }
  }

  async function handleApproveSource(id: string) {
    setReviewingSourceId(id)
    try {
      await approveFeedSource(id)
      await fetchFeedSources()
    } catch {
      alert("Error al aprobar el medio")
    } finally {
      setReviewingSourceId(null)
    }
  }

  async function handleRejectSource(id: string) {
    setReviewingSourceId(id)
    try {
      await rejectFeedSource(id)
      await fetchFeedSources()
    } catch {
      alert("Error al rechazar el medio")
    } finally {
      setReviewingSourceId(null)
    }
  }

  async function handleHideChronicle(id: string) {
    setHidingId(id)
    try {
      await hideChronicle(id)
      setChronicles((prev) => prev.filter((c) => c.id !== id))
    } catch {
      alert("Error al ocultar la crónica")
    } finally {
      setHidingId(null)
    }
  }

  if (!active) return null

  return (
    <section>
      {/* Nueva fuente */}
      <form
        onSubmit={handleCreateSource}
        className="mb-8 flex flex-wrap items-end gap-3 rounded-3xl border border-gray-200 bg-gray-50 p-4"
      >
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Nombre</span>
          <input
            type="text"
            required
            value={newSourceName}
            onChange={e => setNewSourceName(e.target.value)}
            placeholder="Mondo Sonoro"
            className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Dirección RSS</span>
          <input
            type="url"
            required
            value={newSourceFeedUrl}
            onChange={e => setNewSourceFeedUrl(e.target.value)}
            placeholder="https://medio.example/feed/"
            className="w-64 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Web (opcional)</span>
          <input
            type="url"
            value={newSourceUrl}
            onChange={e => setNewSourceUrl(e.target.value)}
            placeholder="https://medio.example"
            className="w-56 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
          />
        </label>
        <button
          type="submit"
          disabled={creatingSource}
          className="rounded-full bg-black px-5 py-2 text-sm font-bold text-white hover:bg-gray-800 disabled:opacity-50 transition-opacity"
        >
          {creatingSource ? "Añadiendo…" : "Añadir fuente"}
        </button>
        {createError && <p className="w-full text-xs font-semibold text-red-500">{createError}</p>}
      </form>

      {feedLoading && (
        <p className="text-sm text-gray-500">Cargando…</p>
      )}
      {feedError && (
        <p className="text-sm text-red-500">{feedError}</p>
      )}

      {!feedLoading && !feedError && (
        <>
          <div className="rounded-3xl border border-gray-200 overflow-hidden mb-8">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Nombre</th>
                  <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500 hidden md:table-cell">Dirección RSS</th>
                  <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Estado</th>
                  <th className="px-5 py-3 text-right font-bold text-xs uppercase tracking-widest text-gray-500">Acción</th>
                </tr>
              </thead>
              <tbody>
                {feedSources.map((s, i) => (
                  <tr
                    key={s.id}
                    className={`${i % 2 === 0 ? "bg-white" : "bg-gray-50/50"} border-b border-gray-100 last:border-0`}
                  >
                    <td className="px-5 py-4 font-semibold">{s.name}</td>
                    <td className="px-5 py-4 text-gray-500 hidden md:table-cell truncate max-w-xs">{s.feedUrl}</td>
                    <td className="px-5 py-4">{feedSourceStatusBadge(s.status)}</td>
                    <td className="px-5 py-4 text-right flex justify-end gap-2">
                      {s.status === "PENDING_APPROVAL" && (
                        <>
                          <button
                            disabled={reviewingSourceId === s.id}
                            onClick={() => handleRejectSource(s.id)}
                            className="rounded-full border border-gray-300 px-4 py-1.5 text-xs font-bold text-gray-700 hover:border-black hover:text-black disabled:opacity-50 transition-all"
                          >
                            {reviewingSourceId === s.id ? "…" : "Rechazar"}
                          </button>
                          <button
                            disabled={reviewingSourceId === s.id}
                            onClick={() => handleApproveSource(s.id)}
                            className="rounded-full bg-black px-4 py-1.5 text-xs font-bold text-white hover:bg-gray-800 disabled:opacity-50 transition-opacity"
                          >
                            {reviewingSourceId === s.id ? "…" : "Aprobar"}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {feedSources.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-sm text-gray-500">Sin medios registrados</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Crónicas visibles — ocultar puntualmente */}
          <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-gray-500">Crónicas publicadas</p>
          <div className="rounded-3xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Título</th>
                  <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500 hidden md:table-cell">Fuente</th>
                  <th className="px-5 py-3 text-right font-bold text-xs uppercase tracking-widest text-gray-500">Acción</th>
                </tr>
              </thead>
              <tbody>
                {chronicles.map((c, i) => (
                  <tr
                    key={c.id}
                    className={`${i % 2 === 0 ? "bg-white" : "bg-gray-50/50"} border-b border-gray-100 last:border-0`}
                  >
                    <td className="px-5 py-4 font-semibold truncate max-w-md">{c.title}</td>
                    <td className="px-5 py-4 text-gray-500 hidden md:table-cell">{c.sourceName}</td>
                    <td className="px-5 py-4 text-right">
                      <button
                        disabled={hidingId === c.id}
                        onClick={() => handleHideChronicle(c.id)}
                        className="rounded-full border border-gray-300 px-4 py-1.5 text-xs font-bold text-gray-700 hover:border-black hover:text-black disabled:opacity-50 transition-all"
                      >
                        {hidingId === c.id ? "…" : "Ocultar"}
                      </button>
                    </td>
                  </tr>
                ))}
                {chronicles.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-5 py-8 text-center text-sm text-gray-500">Sin crónicas publicadas</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}
