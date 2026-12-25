"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ChevronLeft, Pencil, Trash2, Check, X } from "lucide-react"
import { getJournalEntry, updateJournalEntry, deleteJournalEntry, deleteJournalMedia } from "@/lib/api/journal"
import type { JournalEntryResponse } from "@/lib/api/types/journal"
import { JournalEntryDetail } from "@/components/fan/journal/entry-detail"
import { JournalEntryForm, toDraft, type EditDraft } from "@/components/fan/journal/entry-form"
import { Navbar } from "@/components/navigation/navbar"

export default function JournalEntryDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [entry, setEntry] = useState<JournalEntryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<EditDraft | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getJournalEntry(id)
      .then((e) => {
        if (cancelled) return
        setEntry(e)
        setDraft(toDraft(e))
      })
      .catch(() => {
        if (!cancelled) setError("No se ha podido cargar la entrada.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  async function handleSave() {
    if (!entry || !draft || saving) return
    const sameArtist = draft.artistName === (entry.artistName ?? "")
    setSaving(true)
    setSaveError(null)
    try {
      const updated = await updateJournalEntry(id, {
        // Los enlaces a la ficha no se editan aquí: sin reenviarlos, guardar los borraría.
        artistId: sameArtist ? entry.artistId : null,
        eventId: entry.eventId,
        artistName: draft.artistName || null,
        date: draft.date,
        datePrecision: draft.datePrecision,
        venueName: draft.venueName || null,
        city: draft.city || null,
        notes: draft.notes || null,
        criteria: draft.criteria,
        genre: draft.genre,
        visibility: draft.visibility,
      })
      setEntry((prev) => ({ ...updated, media: prev?.media ?? [] }))
      setEditing(false)
    } catch {
      setSaveError("Error al guardar los cambios.")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!confirm("¿Borrar esta entrada del diario? No se puede deshacer.")) return
    try {
      await deleteJournalEntry(id)
      router.push("/journal")
    } catch {
      setError("Error al borrar la entrada.")
    }
  }

  async function handleDeleteMedia(mediaId: string) {
    if (!entry) return
    try {
      await deleteJournalMedia(entry.entryId, mediaId)
      setEntry({ ...entry, media: entry.media.filter((m) => m.mediaId !== mediaId) })
    } catch {
      setError("Error al borrar el adjunto.")
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <p className="pt-32 text-center text-sm font-semibold text-gray-500">Cargando…</p>
      </div>
    )
  }

  if (error && !entry) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <p className="pt-32 text-center text-sm font-semibold text-red-600">{error}</p>
      </div>
    )
  }

  if (!entry || !draft) return null

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-24 md:px-8">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/journal"
            aria-label="Volver al diario"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 hover:border-black"
          >
            <ChevronLeft className="h-5 w-5 text-black" />
          </Link>
          <div className="flex gap-2">
            {editing ? (
              <>
                <button
                  onClick={() => {
                    setEditing(false)
                    setDraft(toDraft(entry))
                  }}
                  className="flex items-center gap-1.5 rounded-full border border-gray-300 px-4 py-2 text-xs font-bold uppercase tracking-widest text-black hover:border-black"
                >
                  <X className="h-3.5 w-3.5" /> Cancelar
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1.5 rounded-full bg-black px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-gray-800 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" /> {saving ? "Guardando…" : "Guardar"}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-1.5 rounded-full border border-gray-300 px-4 py-2 text-xs font-bold uppercase tracking-widest text-black hover:border-black"
                >
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </button>
                <button
                  onClick={handleDelete}
                  className="flex items-center gap-1.5 rounded-full border border-gray-300 px-4 py-2 text-xs font-bold uppercase tracking-widest text-gray-500 hover:border-black hover:text-black"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Borrar
                </button>
              </>
            )}
          </div>
        </div>

        {saveError && <p className="mb-4 text-xs font-semibold text-red-600">{saveError}</p>}

        {editing ? (
          <JournalEntryForm draft={draft} onChange={setDraft} />
        ) : (
          <JournalEntryDetail entry={entry} onDeleteMedia={handleDeleteMedia} />
        )}
      </main>
    </div>
  )
}
