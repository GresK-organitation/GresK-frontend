"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ChevronLeft, ArrowRight, Zap, Check } from "lucide-react"
import { createJournalEntry, uploadJournalMedia, getRatingTemplates } from "@/lib/api/journal"
import type {
  CreateJournalEntryRequest,
  JournalCriterion,
  MusicGenre,
  DatePrecision,
  JournalVisibility,
} from "@/lib/api/types/journal"
import { RatingCriteriaEditor } from "@/components/fan/journal/rating-criteria-editor"
import { MediaUploader, type PendingMedia } from "@/components/fan/journal/media-uploader"

// Mismo enum MusicGenre que el backend — duplicado localmente siguiendo la
// convención existente de GENRES en app/promoter/artists/new/page.tsx.
const GENRES: { label: string; value: MusicGenre }[] = [
  { label: "Rock", value: "ROCK" },
  { label: "Indie", value: "INDIE" },
  { label: "Pop", value: "POP" },
  { label: "Electrónica", value: "ELECTRONIC" },
  { label: "Techno", value: "TECHNO" },
  { label: "House", value: "HOUSE" },
  { label: "Jazz", value: "JAZZ" },
  { label: "Hip-Hop", value: "HIP_HOP" },
  { label: "Metal", value: "METAL" },
  { label: "Flamenco", value: "FLAMENCO" },
  { label: "R&B", value: "R_AND_B" },
  { label: "Punk", value: "PUNK" },
  { label: "Trap", value: "TRAP" },
  { label: "Reggaeton", value: "REGGAETON" },
  { label: "Latin Jazz", value: "LATIN_JAZZ" },
  { label: "Clásica", value: "CLASSICAL" },
  { label: "Sorpresa", value: "SURPRISE" },
]

type Step = 1 | 2

interface EntryDraft {
  artistName: string
  date: string
  datePrecision: DatePrecision
  venueName: string
  city: string
  notes: string
  criteria: JournalCriterion[]
  genre: MusicGenre | null
  visibility: JournalVisibility
}

const STEP_LABELS: Record<Step, string> = {
  1: "Detalles del concierto",
  2: "Fotos y vídeo",
}

export default function NewJournalEntryPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>(1)
  const [draft, setDraft] = useState<EntryDraft>({
    artistName: "",
    date: "",
    datePrecision: "EXACT_DATE",
    venueName: "",
    city: "",
    notes: "",
    criteria: [],
    genre: null,
    visibility: "PRIVATE",
  })
  const [media, setMedia] = useState<PendingMedia[]>([])
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [createdEntryId, setCreatedEntryId] = useState<string | null>(null)

  const update = <K extends keyof EntryDraft>(k: K, v: EntryDraft[K]) => setDraft((p) => ({ ...p, [k]: v }))

  const progress = (step / 2) * 100
  const stepValid: Record<Step, boolean> = {
    1: draft.artistName.trim().length > 0 && draft.date.trim().length > 0,
    2: true,
  }

  async function handleGenreChange(genre: MusicGenre) {
    update("genre", genre)
    if (draft.criteria.length === 0) {
      try {
        const { suggestions } = await getRatingTemplates(genre)
        update("criteria", suggestions.map((label) => ({ label, value: 3 })))
      } catch {
        // Las sugerencias son solo un prefill opcional; si fallan, el usuario sigue
        // pudiendo añadir criterios a mano.
      }
    }
  }

  function goBack() {
    if (step > 1) setStep((step - 1) as Step)
  }
  function goNext() {
    if (step < 2) setStep((step + 1) as Step)
  }

  async function handleSave() {
    if (saving) return
    setSaving(true)
    setSaveError(null)
    try {
      let entryId = createdEntryId
      if (!entryId) {
        const payload: CreateJournalEntryRequest = {
          artistName: draft.artistName || null,
          date: draft.date,
          datePrecision: draft.datePrecision,
          venueName: draft.venueName || null,
          city: draft.city || null,
          notes: draft.notes || null,
          criteria: draft.criteria,
          genre: draft.genre,
          visibility: draft.visibility,
        }
        const created = await createJournalEntry(payload)
        entryId = created.entryId
        setCreatedEntryId(entryId)
      }

      for (const item of media) {
        await uploadJournalMedia(entryId, item.mediaType, item.file, item.durationSeconds)
      }

      router.push(`/journal/${entryId}`)
    } catch {
      setSaveError("Error al guardar la entrada. Inténtalo de nuevo.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-2xl items-center gap-4 px-6 py-5">
          {step > 1 ? (
            <button
              aria-label="Volver al paso anterior"
              onClick={goBack}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 transition-colors hover:border-black"
            >
              <ChevronLeft className="h-5 w-5 text-black" />
            </button>
          ) : (
            <Link
              href="/journal"
              aria-label="Volver al diario"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 transition-colors hover:border-black"
            >
              <ChevronLeft className="h-5 w-5 text-black" />
            </Link>
          )}
          <div className="flex-1">
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
              <div className="h-full bg-black transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Paso {step} de 2 · {STEP_LABELS[step]}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 pb-32 pt-10">
        {step === 1 ? (
          <Step1Details draft={draft} update={update} onGenreChange={handleGenreChange} />
        ) : (
          <Step2Media media={media} setMedia={setMedia} />
        )}
      </main>

      <div className="fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white p-6">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          {step > 1 && (
            <button
              onClick={goBack}
              className="flex h-14 items-center justify-center rounded-full border border-gray-300 bg-white px-6 text-sm font-bold uppercase tracking-widest text-black transition-all hover:border-black"
            >
              Atrás
            </button>
          )}
          {step < 2 ? (
            <button
              onClick={goNext}
              disabled={!stepValid[step]}
              className={`flex h-14 flex-1 items-center justify-center gap-2 rounded-full text-sm font-bold uppercase tracking-widest transition-all ${
                stepValid[step] ? "bg-black text-white hover:bg-gray-800" : "cursor-not-allowed bg-gray-200 text-gray-400"
              }`}
            >
              Siguiente <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex flex-1 flex-col gap-2">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-black text-sm font-bold uppercase tracking-widest text-white transition-all hover:bg-gray-800 disabled:opacity-50"
              >
                {saving ? "Guardando…" : "Guardar entrada"} <Zap className="h-4 w-4" />
              </button>
              {saveError && <p className="text-center text-xs text-red-600">{saveError}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Step1Details({
  draft,
  update,
  onGenreChange,
}: {
  draft: EntryDraft
  update: <K extends keyof EntryDraft>(k: K, v: EntryDraft[K]) => void
  onGenreChange: (genre: MusicGenre) => void
}) {
  return (
    <div>
      <h1 className="text-4xl font-black tracking-tight text-black md:text-5xl">
        ¿A qué concierto
        <br />
        fuiste?
      </h1>
      <p className="mt-3 text-base text-gray-500">Añade una entrada libre a tu diario musical.</p>

      <label className="block mt-8">
        <Label>Artista</Label>
        <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 transition-all focus-within:border-black">
          <input
            type="text"
            value={draft.artistName}
            onChange={(e) => update("artistName", e.target.value)}
            placeholder="Ej: Rosalía"
            maxLength={150}
            className="w-full bg-transparent text-lg font-black text-black placeholder:text-gray-500 focus:outline-none"
          />
        </div>
      </label>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <Label>Fecha</Label>
          <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 transition-all focus-within:border-black">
            <input
              type="date"
              value={draft.date}
              onChange={(e) => update("date", e.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-black focus:outline-none"
            />
          </div>
        </label>
        <label className="block">
          <Label>Precisión</Label>
          <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 transition-all focus-within:border-black">
            <select
              value={draft.datePrecision}
              onChange={(e) => update("datePrecision", e.target.value as DatePrecision)}
              className="w-full bg-transparent text-sm font-semibold text-black focus:outline-none"
            >
              <option value="EXACT_DATE">Fecha exacta</option>
              <option value="MONTH">Solo mes</option>
              <option value="YEAR">Solo año</option>
            </select>
          </div>
        </label>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <Label>Sala (opcional)</Label>
          <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 transition-all focus-within:border-black">
            <input
              type="text"
              value={draft.venueName}
              onChange={(e) => update("venueName", e.target.value)}
              placeholder="Ej: Razzmatazz"
              maxLength={150}
              className="w-full bg-transparent text-sm text-black placeholder:text-gray-500 focus:outline-none"
            />
          </div>
        </label>
        <label className="block">
          <Label>Ciudad (opcional)</Label>
          <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 transition-all focus-within:border-black">
            <input
              type="text"
              value={draft.city}
              onChange={(e) => update("city", e.target.value)}
              placeholder="Ej: Barcelona"
              maxLength={100}
              className="w-full bg-transparent text-sm text-black placeholder:text-gray-500 focus:outline-none"
            />
          </div>
        </label>
      </div>

      <div className="mt-8">
        <Label>Género (opcional)</Label>
        <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {GENRES.map(({ label, value }) => {
            const sel = draft.genre === value
            return (
              <button
                key={value}
                onClick={() => onGenreChange(value)}
                className={`flex items-center justify-between rounded-full border px-4 py-2.5 text-sm font-semibold transition-all ${
                  sel ? "border-black bg-black text-white" : "border-gray-300 bg-white text-black hover:border-black"
                }`}
              >
                <span>{label}</span>
                {sel && <Check className="h-4 w-4" />}
              </button>
            )
          })}
        </div>
      </div>

      <label className="block mt-8">
        <Label>Notas (opcional)</Label>
        <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 transition-all focus-within:border-black">
          <textarea
            value={draft.notes}
            onChange={(e) => update("notes", e.target.value.slice(0, 1000))}
            placeholder="¿Qué recuerdas de esa noche?"
            rows={4}
            className="w-full resize-none bg-transparent text-sm text-black placeholder:text-gray-500 focus:outline-none"
          />
          <p className="mt-1 text-right text-[10px] font-semibold text-gray-500">{draft.notes.length}/1000</p>
        </div>
      </label>

      <div className="mt-8">
        <Label>Tus criterios</Label>
        <div className="mt-2">
          <RatingCriteriaEditor criteria={draft.criteria} onChange={(c) => update("criteria", c)} />
        </div>
      </div>

      <div className="mt-8">
        <Label>Visibilidad</Label>
        <div className="mt-2 grid grid-cols-2 gap-2.5">
          {(["PRIVATE", "PUBLIC"] as JournalVisibility[]).map((v) => (
            <button
              key={v}
              onClick={() => update("visibility", v)}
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
  )
}

function Step2Media({ media, setMedia }: { media: PendingMedia[]; setMedia: (m: PendingMedia[]) => void }) {
  return (
    <div>
      <h1 className="text-4xl font-black tracking-tight text-black md:text-5xl">
        Fotos y
        <br />
        vídeo
      </h1>
      <p className="mt-3 text-base text-gray-500">Opcional — hasta 10 fotos y 5 vídeos de máximo 15 segundos.</p>
      <div className="mt-8">
        <MediaUploader items={media} onChange={setMedia} />
      </div>
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">{children}</span>
}
