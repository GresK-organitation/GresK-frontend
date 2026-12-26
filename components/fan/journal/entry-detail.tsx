import Image from "next/image"
import { Trash2, Calendar, MapPin } from "lucide-react"
import type { JournalEntryResponse } from "@/lib/api/types/journal"
import { GENRE_LABELS, fmtJournalDate } from "@/components/fan/journal/journal-entry-card"

export function JournalEntryDetail({ entry, onDeleteMedia }: {
  entry: JournalEntryResponse
  onDeleteMedia: (mediaId: string) => void
}) {
  return (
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
                onClick={() => onDeleteMedia(m.mediaId)}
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
  )
}
