"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { addListItem } from "@/lib/api/curation"
import type { ListEntryType } from "@/lib/api/types/curation"
import { ApiError } from "@/lib/api/client"
import { getMyJournalEntries } from "@/lib/api/journal"
import type { JournalEntryResponse } from "@/lib/api/types/journal"
import { getUserAttendedEvents, getEventReviews } from "@/lib/api/review"
import type { ReviewResponse, AttendedEventResponse } from "@/lib/api/types/review"

interface Props {
  listId: string
  existingEntryIds: string[]
  onClose: () => void
  onAdded: () => void
}

export function AddItemModal({ listId, existingEntryIds, onClose, onAdded }: Props) {
  const [tab, setTab] = useState<ListEntryType>("JOURNAL_ENTRY")
  const [entries, setEntries] = useState<JournalEntryResponse[]>([])
  const [attended, setAttended] = useState<AttendedEventResponse[]>([])
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [reviews, setReviews] = useState<ReviewResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [adding, setAdding] = useState<string | null>(null)

  useEffect(() => {
    setError(null)
    if (tab === "JOURNAL_ENTRY") {
      setLoading(true)
      getMyJournalEntries({ size: 50 })
        .then((res) => setEntries(res.content))
        .catch(() => setError("Error al cargar tus entradas de diario."))
        .finally(() => setLoading(false))
    } else {
      setLoading(true)
      // Solo eventos ya asistidos con reseña — no existe un buscador global de reseñas.
      getUserAttendedEvents()
        .then((res) => setAttended(res.filter((e) => !e.pending && e.reviewId)))
        .catch(() => setError("Error al cargar tus eventos."))
        .finally(() => setLoading(false))
    }
  }, [tab])

  useEffect(() => {
    if (!selectedEventId) return
    setLoading(true)
    getEventReviews(selectedEventId)
      .then(setReviews)
      .catch(() => setError("Error al cargar las reseñas del evento."))
      .finally(() => setLoading(false))
  }, [selectedEventId])

  async function handleAdd(entryId: string) {
    if (adding) return
    setAdding(entryId)
    setError(null)
    try {
      await addListItem(listId, { entryType: tab, entryId })
      onAdded()
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) setError("Ese elemento ya está en la lista.")
      else if (e instanceof ApiError && e.status === 404) setError("Ese elemento ya no existe.")
      else setError("Error al añadir el elemento.")
    } finally {
      setAdding(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-3xl border border-gray-200 bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-black text-black">Añadir a la lista</h2>
          <button aria-label="Cerrar" onClick={onClose} className="text-gray-500 hover:text-black">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 flex gap-1 rounded-full border border-gray-200 bg-gray-50 p-1">
          <button
            onClick={() => {
              setTab("JOURNAL_ENTRY")
              setSelectedEventId(null)
            }}
            className={`flex-1 rounded-full py-2 text-xs font-bold transition-all ${
              tab === "JOURNAL_ENTRY" ? "bg-black text-white" : "text-gray-500 hover:text-black"
            }`}
          >
            Diario
          </button>
          <button
            onClick={() => {
              setTab("VERIFIED_REVIEW")
              setSelectedEventId(null)
            }}
            className={`flex-1 rounded-full py-2 text-xs font-bold transition-all ${
              tab === "VERIFIED_REVIEW" ? "bg-black text-white" : "text-gray-500 hover:text-black"
            }`}
          >
            Reseña
          </button>
        </div>

        {error && <p className="mb-3 text-xs font-semibold text-red-600">{error}</p>}

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <p className="py-8 text-center text-sm font-semibold text-gray-500">Cargando…</p>
          ) : tab === "JOURNAL_ENTRY" ? (
            entries.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">No tienes entradas de diario todavía.</p>
            ) : (
              <div className="space-y-2">
                {entries.map((e) => {
                  const already = existingEntryIds.includes(e.entryId)
                  return (
                    <button
                      key={e.entryId}
                      onClick={() => handleAdd(e.entryId)}
                      disabled={already || adding === e.entryId}
                      className="flex w-full items-center justify-between rounded-2xl border border-gray-200 bg-white p-3 text-left transition-all hover:border-black disabled:opacity-40"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-black">{e.artistName ?? "Artista sin nombre"}</p>
                        <p className="text-xs text-gray-500">{e.date}</p>
                      </div>
                      {already && <span className="text-[10px] font-bold uppercase text-gray-500">Ya está</span>}
                    </button>
                  )
                })}
              </div>
            )
          ) : selectedEventId ? (
            reviews.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">Este evento no tiene reseñas.</p>
            ) : (
              <div className="space-y-2">
                <button onClick={() => setSelectedEventId(null)} className="mb-2 text-xs font-bold text-gray-500 hover:text-black">
                  ← Cambiar evento
                </button>
                {reviews.map((r) => {
                  const already = existingEntryIds.includes(r.reviewId)
                  return (
                    <button
                      key={r.reviewId}
                      onClick={() => handleAdd(r.reviewId)}
                      disabled={already || adding === r.reviewId}
                      className="flex w-full items-center justify-between rounded-2xl border border-gray-200 bg-white p-3 text-left transition-all hover:border-black disabled:opacity-40"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-black">{r.authorName ?? "Reseña"}</p>
                        <p className="truncate text-xs text-gray-500">{r.comment ?? `${r.overallRating}/5`}</p>
                      </div>
                      {already && <span className="text-[10px] font-bold uppercase text-gray-500">Ya está</span>}
                    </button>
                  )
                })}
              </div>
            )
          ) : attended.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">No tienes eventos con reseñas cargadas.</p>
          ) : (
            <div className="space-y-2">
              {attended.map((e) => (
                <button
                  key={e.eventId}
                  onClick={() => setSelectedEventId(e.eventId)}
                  className="flex w-full items-center justify-between rounded-2xl border border-gray-200 bg-white p-3 text-left transition-all hover:border-black"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-black">{e.title}</p>
                    <p className="text-xs text-gray-500">{e.venue}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
