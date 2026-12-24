"use client"

import Image from "next/image"
import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ChevronLeft, Pencil, Trash2, Calendar, MapPin, Check, X } from "lucide-react"
import { getJournalEntry, updateJournalEntry, deleteJournalEntry, deleteJournalMedia } from "@/lib/api/journal"
import type { JournalEntryResponse, JournalVisibility, MusicGenre, DatePrecision } from "@/lib/api/types/journal"
import { RatingCriteriaEditor } from "@/components/fan/journal/rating-criteria-editor"
import { GENRE_LABELS, fmtJournalDate } from "@/components/fan/journal/journal-entry-card"
import { Navbar } from "@/components/navigation/navbar"

const GENRE_OPTIONS = Object.entries(GENRE_LABELS).map(([value, label]) => ({ value: value as MusicGenre, label }))

interface EditDraft {
  artistName: string
  date: string
  datePrecision: DatePrecision
  venueName: string
  city: string
  notes: string
  criteria: { label: string; value: number }[]
  genre: MusicGenre | null
  visibility: JournalVisibility
}

function toDraft(entry: JournalEntryResponse): EditDraft {
  return {
    artistName: entry.artistName ?? "",
    date: entry.date,
    datePrecision: entry.datePrecision,
    venueName: entry.venueName ?? "",
    city: entry.city ?? "",
    notes: entry.notes ?? "",
    criteria: entry.criteria,
    genre: entry.genre,
    visibility: entry.visibility,
  }
}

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

        {!editing ? (
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              {entry.genre ? GENRE_LABELS[entry.genre] ?? entry.genre : "Sin género"} ·{" "}
              {entry.visibility === "PUBLIC" ? "Pública" : "Privada"}
            </p>
            <h1 className="mt-1 text-3xl font-black md:text-4xl">{entry.artistName ?? "Artista sin nombre"}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold text-gray-500">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4" /> {fmtJournalDate(entry)}
              </span>
              {entry.venueName && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" /> {entry.venueName}
                  {entry.city ? `, ${entry.city}` : ""}
                </span>
              )}
            </div>

            {entry.media.length > 0 && (
              <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {entry.media.map((m) => (
                  <div key={m.mediaId} className="group relative aspect-square overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
                    {m.mediaType === "PHOTO" ? (
                      <Image src={m.url} alt="" fill sizes="(max-width: 640px) 33vw, 160px" className="object-cover grayscale" />
                    ) : (
                      <video src={m.url} className="h-full w-full object-cover grayscale" muted controls />
                    )}
                    <button
                      aria-label="Eliminar foto o vídeo"
                      onClick={() => handleDeleteMedia(m.mediaId)}
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {entry.notes && (
              <p className="mt-6 rounded-3xl border border-gray-200 bg-gray-50 p-5 text-sm leading-relaxed text-gray-700">
                {entry.notes}
              </p>
            )}

            {entry.criteria.length > 0 && (
              <div className="mt-6 space-y-2">
                {entry.criteria.map((c) => (
                  <div key={c.label} className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-3">
                    <span className="text-sm font-bold text-black">{c.label}</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((v) => (
                        <span key={v} className={`h-2 w-2 rounded-full ${v <= c.value ? "bg-black" : "bg-gray-200"}`} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            <Label>Artista</Label>
            <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 focus-within:border-black">
              <input
                aria-label="Artista"
                type="text"
                value={draft.artistName}
                onChange={(e) => setDraft({ ...draft, artistName: e.target.value })}
                className="w-full bg-transparent text-lg font-black text-black focus:outline-none"
              />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <Label>Fecha</Label>
                <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 focus-within:border-black">
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    className="w-full bg-transparent text-sm font-semibold text-black focus:outline-none"
                  />
                </div>
              </label>
              <label className="block">
                <Label>Precisión</Label>
                <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 focus-within:border-black">
                  <select
                    value={draft.datePrecision}
                    onChange={(e) => setDraft({ ...draft, datePrecision: e.target.value as DatePrecision })}
                    className="w-full bg-transparent text-sm font-semibold text-black focus:outline-none"
                  >
                    <option value="EXACT_DATE">Fecha exacta</option>
                    <option value="MONTH">Solo mes</option>
                    <option value="YEAR">Solo año</option>
                  </select>
                </div>
              </label>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <Label>Sala</Label>
                <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 focus-within:border-black">
                  <input
                    type="text"
                    value={draft.venueName}
                    onChange={(e) => setDraft({ ...draft, venueName: e.target.value })}
                    className="w-full bg-transparent text-sm text-black focus:outline-none"
                  />
                </div>
              </label>
              <label className="block">
                <Label>Ciudad</Label>
                <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 focus-within:border-black">
                  <input
                    type="text"
                    value={draft.city}
                    onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                    className="w-full bg-transparent text-sm text-black focus:outline-none"
                  />
                </div>
              </label>
            </div>

            <div className="mt-4">
              <Label>Género</Label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {GENRE_OPTIONS.map(({ label, value }) => {
                  const sel = draft.genre === value
                  return (
                    <button
                      key={value}
                      onClick={() => setDraft({ ...draft, genre: value })}
                      className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition-all ${
                        sel ? "border-black bg-black text-white" : "border-gray-300 bg-white text-black hover:border-black"
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>

            <label className="block mt-4">
              <Label>Notas</Label>
              <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 focus-within:border-black">
                <textarea
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value.slice(0, 1000) })}
                  rows={4}
                  className="w-full resize-none bg-transparent text-sm text-black focus:outline-none"
                />
              </div>
            </label>

            <div className="mt-4">
              <Label>Criterios</Label>
              <div className="mt-2">
                <RatingCriteriaEditor criteria={draft.criteria} onChange={(c) => setDraft({ ...draft, criteria: c })} />
              </div>
            </div>

            <div className="mt-4">
              <Label>Visibilidad</Label>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                {(["PRIVATE", "PUBLIC"] as JournalVisibility[]).map((v) => (
                  <button
                    key={v}
                    onClick={() => setDraft({ ...draft, visibility: v })}
                    className={`rounded-full border px-4 py-2.5 text-sm font-semibold transition-all ${
                      draft.visibility === v ? "border-black bg-black text-white" : "border-gray-300 bg-white text-black hover:border-black"
                    }`}
                  >
                    {v === "PRIVATE" ? "Privada" : "Pública"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">{children}</span>
}
