"use client"

import { useState } from "react"
import { X, CheckCircle2, Circle, Loader2, AlertCircle, Link2 } from "lucide-react"
import {
  getEventChecklist,
  confirmChecklistItem,
  linkRiderToEvent,
  updateEventChecklist,
  RIDER_ITEM_CATEGORY_LABELS, getArtistRiders } from "@/lib/api/rider"
import type { ChecklistResponse, ChecklistEntryResponse } from "@/lib/api/types/rider"
import { useLoad } from "@/hooks/use-load"
import { getMyArtists } from "@/lib/api/artist"
import { errorMessage, toast } from "@/lib/toast"

// ── Props ─────────────────────────────────────────────────────────────────────

interface RiderChecklistModalProps {
  eventId: string
  eventTitle: string
  hasRider: boolean       // whether a checklist already exists
  onClose: () => void
}

// ── Component ─────────────────────────────────────────────────────────────────

export function RiderChecklistModal({
  eventId,
  eventTitle,
  hasRider,
  onClose,
}: RiderChecklistModalProps) {
  const loaded = useLoad(hasRider ? eventId : null, () => getEventChecklist(eventId))
  const [updated, setChecklist] = useState<ChecklistResponse | null>(null)
  const checklist = updated ?? loaded.data ?? null
  const loading = loaded.loading
  const [actionError, setError] = useState<string | null>(null)
  const error = loaded.error ? "No se pudo cargar el checklist" : actionError
  const [confirming, setConfirming] = useState<string | null>(null)

  // Link rider flow
  const [showLinkFlow, setShowLinkFlow] = useState(!hasRider)
  const [selectedArtist, setSelectedArtist] = useState("")
  const [selectedRider, setSelectedRider]   = useState("")
  const [linking, setLinking] = useState(false)
  const { data: artists = [] } = useLoad(showLinkFlow ? "artists" : null, getMyArtists)
  const artistRiders = useLoad(selectedArtist || null, async () => {
    const all = await getArtistRiders(selectedArtist)
    return all.filter((r) => r.status === "PUBLISHED" && !r.archived)
  })
  const riders = artistRiders.loading || artistRiders.error ? [] : artistRiders.data ?? []

  function handleArtistChange(artistId: string) {
    setSelectedArtist(artistId)
    setSelectedRider("")
  }

  async function handleLinkRider() {
    if (!selectedRider) return
    try {
      setLinking(true)
      const data = checklist
        ? await updateEventChecklist(eventId, selectedRider)
        : await linkRiderToEvent(eventId, selectedRider)
      setChecklist(data)
      setShowLinkFlow(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al vincular rider")
    } finally {
      setLinking(false)
    }
  }

  async function handleConfirm(entryId: string) {
    if (!checklist) return
    try {
      setConfirming(entryId)
      await confirmChecklistItem(eventId, entryId)
      // Se vuelve a pedir entero: la respuesta de confirmar no trae los cambios pendientes del rider.
      setChecklist(await getEventChecklist(eventId))
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo confirmar"))
    } finally {
      setConfirming(null)
    }
  }

  async function handleSync() {
    setLinking(true)
    try {
      setChecklist(await updateEventChecklist(eventId))
      toast.success("Checklist actualizado")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo actualizar el checklist"))
    } finally {
      setLinking(false)
    }
  }

  const changes = checklist?.changes
  const changed = changes ? changes.added.length + changes.changed.length + changes.removed.length : 0

  // Group items by category
  const grouped = checklist
    ? checklist.items.reduce<Record<string, ChecklistEntryResponse[]>>((acc, item) => {
        const cat = item.category
        if (!acc[cat]) acc[cat] = []
        acc[cat].push(item)
        return acc
      }, {})
    : {}

  const requiredItems  = checklist?.items.filter((i) => i.required) ?? []
  const confirmedCount = requiredItems.filter((i) => i.confirmed).length

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border-2 border-black bg-white shadow-[8px_8px_0_0_#000]">
        {/* Header */}
        <div className="flex items-start justify-between border-b-2 border-black p-6 pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-600">
              Rider
            </p>
            <h2 className="text-lg font-black text-black">{eventTitle}</h2>
          </div>
          <button
            aria-label="Cerrar"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-black transition-colors hover:bg-black hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-gray-600" />
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-2xl bg-gray-50 p-4 text-sm text-gray-600">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Link rider flow */}
          {!loading && showLinkFlow && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                {checklist
                  ? "Elige el rider nuevo. Lo ya confirmado se conserva en lo que no cambie."
                  : "Vincula un rider listo a este show para generar el checklist de preparación."}
              </p>

              <div className="space-y-3">
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-widest text-gray-600 block mb-1.5">
                    Artista
                  </span>
                  <select
                    value={selectedArtist}
                    onChange={(e) => handleArtistChange(e.target.value)}
                    className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black"
                  >
                    <option value="">Selecciona artista...</option>
                    {artists.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </label>

                {selectedArtist && (
                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-widest text-gray-600 block mb-1.5">
                      Rider
                    </span>
                    {artistRiders.loading ? (
                      <p className="py-2 text-xs text-gray-600">Cargando riders…</p>
                    ) : riders.length === 0 ? (
                      <p className="text-xs text-gray-600 py-2">
                        No hay riders listos para este artista.
                      </p>
                    ) : (
                      <select
                        value={selectedRider}
                        onChange={(e) => setSelectedRider(e.target.value)}
                        className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black"
                      >
                        <option value="">Selecciona rider...</option>
                        {riders.map((r) => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    )}
                  </label>
                )}
              </div>

              <button
                onClick={handleLinkRider}
                disabled={!selectedRider || linking}
                className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-black bg-black py-3 text-sm font-semibold text-white shadow-[3px_3px_0_0_#000] transition-all hover:shadow-[4px_4px_0_0_#000] disabled:opacity-40 disabled:shadow-none"
              >
                {linking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Link2 className="h-4 w-4" />
                )}
                {checklist ? "Cambiar de rider" : "Vincular y generar checklist"}
              </button>
            </div>
          )}

          {/* Checklist */}
          {checklist && !showLinkFlow && (
            <div className="space-y-5">
              {changed > 0 && changes && (
                <div className="space-y-2 border border-[#FF3B00] p-4 text-sm text-black">
                  <p className="font-bold">El rider ha cambiado desde que se hizo este checklist.</p>
                  {changes.added.length > 0 && <p>Nuevo: {changes.added.join(", ")}</p>}
                  {changes.changed.length > 0 && <p>Modificado: {changes.changed.join(", ")}</p>}
                  {changes.removed.length > 0 && <p>Ya no se pide: {changes.removed.join(", ")}</p>}
                  <button onClick={handleSync} disabled={linking} className="border border-black bg-black px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
                    Actualizar checklist
                  </button>
                </div>
              )}
              <button
                onClick={() => setShowLinkFlow(true)}
                className="text-sm font-semibold underline underline-offset-4"
              >
                Cambiar de rider
              </button>
              {/* Progress */}
              <div className="rounded-2xl bg-gray-50 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-widest text-gray-600">
                    Progreso
                  </span>
                  <span className="text-lg font-black text-black">
                    {checklist.completionPercent}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-black transition-all duration-500"
                    style={{ width: `${checklist.completionPercent}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-gray-600">
                  {confirmedCount} de {requiredItems.length} requeridos confirmados
                </p>
              </div>

              {/* Items by category */}
              {Object.entries(grouped).map(([cat, items]) => (
                <div key={cat}>
                  <h3 className="mb-2 text-[11px] font-bold uppercase tracking-widest text-gray-600">
                    {RIDER_ITEM_CATEGORY_LABELS[cat as keyof typeof RIDER_ITEM_CATEGORY_LABELS] ?? cat}
                  </h3>
                  <div className="space-y-2">
                    {items.map((item) => (
                      <div
                        key={item.entryId}
                        className={`flex items-start gap-3 rounded-2xl border p-3 transition-colors ${
                          item.confirmed
                            ? "border-gray-100 bg-gray-50"
                            : "border-gray-200 bg-white"
                        }`}
                      >
                        <button
                          aria-label={item.confirmed ? "Confirmado" : "Confirmar"}
                          onClick={() => !item.confirmed && handleConfirm(item.entryId)}
                          disabled={item.confirmed || confirming === item.entryId}
                          className="mt-0.5 shrink-0 transition-opacity disabled:opacity-50"
                        >
                          {confirming === item.entryId ? (
                            <Loader2 className="h-5 w-5 animate-spin text-gray-600" />
                          ) : item.confirmed ? (
                            <CheckCircle2 className="h-5 w-5 text-black" />
                          ) : (
                            <Circle className="h-5 w-5 text-gray-500 hover:text-gray-500" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-sm font-semibold ${
                              item.confirmed ? "text-gray-600 line-through" : "text-black"
                            }`}
                          >
                            {item.quantity > 1 ? `${item.quantity}× ` : ""}{item.description}
                          </p>
                          {!item.required && (
                            <span className="text-[11px] font-medium text-gray-600">opcional</span>
                          )}
                          {item.confirmedNotes && (
                            <p className="mt-0.5 text-xs text-gray-600">{item.confirmedNotes}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
