import type { JournalEntryResponse, JournalVisibility, MusicGenre, DatePrecision } from "@/lib/api/types/journal"
import { RatingCriteriaEditor } from "@/components/fan/journal/rating-criteria-editor"
import { GENRE_LABELS } from "@/components/fan/journal/journal-entry-card"
import type { ReactNode } from "react"

const GENRE_OPTIONS = Object.entries(GENRE_LABELS).map(([value, label]) => ({ value: value as MusicGenre, label }))

export interface EditDraft {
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

export function toDraft(entry: JournalEntryResponse): EditDraft {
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

export function JournalEntryForm({ draft, onChange }: { draft: EditDraft; onChange: (draft: EditDraft) => void }) {
  return (
    <div>
      <Label>Artista</Label>
      <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 focus-within:border-black">
        <input
          aria-label="Artista"
          type="text"
          value={draft.artistName}
          onChange={(e) => onChange({ ...draft, artistName: e.target.value })}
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
              onChange={(e) => onChange({ ...draft, date: e.target.value })}
              className="w-full bg-transparent text-sm font-semibold text-black focus:outline-none"
            />
          </div>
        </label>
        <label className="block">
          <Label>Precisión</Label>
          <div className="mt-2 rounded-3xl border border-gray-200 bg-white p-4 focus-within:border-black">
            <select
              value={draft.datePrecision}
              onChange={(e) => onChange({ ...draft, datePrecision: e.target.value as DatePrecision })}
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
              onChange={(e) => onChange({ ...draft, venueName: e.target.value })}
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
              onChange={(e) => onChange({ ...draft, city: e.target.value })}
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
                onClick={() => onChange({ ...draft, genre: value })}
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
            onChange={(e) => onChange({ ...draft, notes: e.target.value.slice(0, 1000) })}
            rows={4}
            className="w-full resize-none bg-transparent text-sm text-black focus:outline-none"
          />
        </div>
      </label>

      <div className="mt-4">
        <Label>Criterios</Label>
        <div className="mt-2">
          <RatingCriteriaEditor criteria={draft.criteria} onChange={(c) => onChange({ ...draft, criteria: c })} />
        </div>
      </div>

      <div className="mt-4">
        <Label>Visibilidad</Label>
        <div className="mt-2 grid grid-cols-2 gap-2.5">
          {(["PRIVATE", "PUBLIC"] as JournalVisibility[]).map((v) => (
            <button
              key={v}
              onClick={() => onChange({ ...draft, visibility: v })}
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

function Label({ children }: { children: ReactNode }) {
  return <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">{children}</span>
}
