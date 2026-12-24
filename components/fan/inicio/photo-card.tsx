"use client"

import Link from "next/link"
import { useState } from "react"
import { EditorialPhoto } from "@/components/ui/editorial-photo"
import { photoUrl } from "@/lib/utils/image"
import { ago, type PhotoSet } from "./model"
import { PhotoViewer, Thumbnails } from "./photos"

/** Fotos de un concierto que no tienen reseña que las acompañe. */
export function PhotoCard({ set, onReported }: { set: PhotoSet; onReported: (entryId: string) => void }) {
  const [open, setOpen] = useState<number | null>(null)
  const first = set.photos[0]

  return (
    <article className="-mx-4 border-y border-black bg-white md:mx-0 md:border-x">
      <div className="px-4 py-3">
        <p className="font-sans text-[15px] text-black">
          <Link href={`/perfil/${first.authorId}?name=${encodeURIComponent(first.authorName)}`} className="font-bold text-black! underline underline-offset-2">
            {first.authorName}
          </Link>{" "}
          ha subido {set.photos.length === 1 ? "una foto" : `${set.photos.length} fotos`}
        </p>
        <p className="mt-1 font-sans text-[15px] font-black uppercase text-black">{set.title}</p>
        <p className="mt-0.5 font-mono text-[11px] uppercase text-black/70">{[set.place, ago(set.createdAt)].filter(Boolean).join(" · ")}</p>
      </div>
      <button type="button" onClick={() => setOpen(0)} aria-label={`Ver foto de ${first.authorName}`} className="relative block aspect-[4/5] w-full overflow-hidden bg-[#2b2b2b]">
        <EditorialPhoto src={photoUrl(first.url, { w: 900, ar: "4:5" })} />
      </button>
      {(set.photos.length > 1 || set.notes || set.eventId) && (
        <div className="flex flex-col gap-3 px-4 py-3">
          <Thumbnails photos={set.photos} from={1} onOpen={setOpen} />
          {set.notes && <p className="font-sans text-sm leading-relaxed text-black">{set.notes}</p>}
          {set.eventId && (
            <Link href={`/events/${set.eventId}`} className="flex min-h-11 items-center justify-center border border-black font-sans text-[13px] font-bold text-black!">
              Ver evento
            </Link>
          )}
        </div>
      )}
      <PhotoViewer photos={set.photos} start={open} onClose={() => setOpen(null)} onReported={onReported} />
    </article>
  )
}
