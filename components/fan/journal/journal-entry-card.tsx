import Link from "next/link"
import Image from "next/image"
import { Calendar, MapPin, ImageIcon } from "lucide-react"
import type { JournalEntryResponse } from "@/lib/api/types/journal"

export const GENRE_LABELS: Record<string, string> = {
  ROCK: "Rock", POP: "Pop", TECHNO: "Techno", REGGAETON: "Reggaeton", HIP_HOP: "Hip-Hop",
  HOUSE: "House", INDIE: "Indie", METAL: "Metal", TRAP: "Trap", JAZZ: "Jazz",
  CLASSICAL: "Clásica", FLAMENCO: "Flamenco", R_AND_B: "R&B", PUNK: "Punk",
  LATIN_JAZZ: "Latin Jazz", ELECTRONIC: "Electrónica", SURPRISE: "Sorpresa",
}

export function fmtJournalDate(entry: Pick<JournalEntryResponse, "date" | "datePrecision">): string {
  const d = new Date(entry.date + "T00:00:00")
  if (entry.datePrecision === "YEAR") return `${d.getFullYear()}`
  if (entry.datePrecision === "MONTH") return d.toLocaleDateString("es-ES", { month: "long", year: "numeric" })
  return d.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })
}

export function JournalEntryCard({ entry }: { entry: JournalEntryResponse }) {
  return (
    <Link
      href={`/journal/${entry.entryId}`}
      className="flex items-center gap-4 rounded-3xl border border-gray-200 bg-white p-4 transition-all hover:border-black hover:shadow-lg"
    >
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gray-50">
        {entry.media[0] ? (
          <Image src={entry.media[0].url} alt="" width={64} height={64} className="h-full w-full object-cover grayscale" />
        ) : (
          <ImageIcon className="h-5 w-5 text-gray-500" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-black text-black">{entry.artistName ?? "Artista sin nombre"}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-gray-500">
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" /> {fmtJournalDate(entry)}
          </span>
          {entry.venueName && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {entry.venueName}
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {entry.genre && (
          <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-[10px] font-bold text-gray-700">
            {GENRE_LABELS[entry.genre] ?? entry.genre}
          </span>
        )}
        {entry.visibility === "PUBLIC" && (
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Público</span>
        )}
      </div>
    </Link>
  )
}
