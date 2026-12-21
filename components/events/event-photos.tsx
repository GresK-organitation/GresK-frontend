"use client"

import { useEffect, useRef, useState } from "react"
import { ConcertPhotos } from "@/components/journal/concert-photos"
import { PhotoViewer, Thumbnails } from "@/components/inicio/photos"
import { photoSets, type Photo } from "@/components/inicio/model"
import { createJournalEntry, getEventJournal, uploadJournalMedia } from "@/lib/api/journal"
import type { EventResponse } from "@/lib/api/events"
import { photoUrl } from "@/lib/utils/image"
import { SHEET_BTN, SHEET_BTN_INVERSE, SheetSection } from "./shared"

const LARGE = 3

/** Fotos del concierto: las tuyas y las que comparte la gente que sigues. */
export function EventPhotos({ event, accountId, attended }: {
  event: EventResponse
  accountId: string | null
  attended: boolean
}) {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [viewing, setViewing] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    getEventJournal(event.id)
      .then((entries) => {
        if (cancelled) return
        setPhotos(
          photoSets(entries)
            .flatMap((s) => s.photos)
            .map((p) => (p.authorId === accountId ? { ...p, own: true, authorName: "Tú" } : p)),
        )
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [event.id, accountId, version])

  if (photos.length === 0 && !attended) return null

  return (
    <SheetSection title="Fotos de la noche">
      {photos.length > 0 ? (
        <>
          <ul className={`grid gap-2 ${photos.length === 1 ? "" : "grid-cols-2"}`}>
            {photos.slice(0, LARGE).map((p, i) => (
              <li key={p.id} className={i === 0 && photos.length >= LARGE ? "row-span-2" : ""}>
                <button
                  type="button"
                  onClick={() => setViewing(i)}
                  aria-label={p.own ? "Ver tu foto" : `Ver foto de ${p.authorName}`}
                  className={`relative block w-full overflow-hidden border border-black bg-black ${
                    photos.length >= LARGE ? (i === 0 ? "h-[216px]" : "h-[104px]") : "h-52"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photoUrl(p.url, { w: 600 })!} alt="" loading="lazy" className="h-full w-full object-cover grayscale" />
                  <span className="absolute bottom-0 left-0 max-w-full truncate bg-black px-2 py-1 font-sans text-xs text-white">{p.authorName}</span>
                </button>
              </li>
            ))}
          </ul>
          <Thumbnails photos={photos} from={LARGE} onOpen={setViewing} />
        </>
      ) : (
        !adding && <p className="font-sans text-[15px]">Aún no hay fotos tuyas ni de la gente que sigues.</p>
      )}

      {attended && (adding ? (
        <AddPhotos
          event={event}
          onCancel={() => setAdding(false)}
          onDone={() => {
            setAdding(false)
            setVersion((v) => v + 1)
          }}
        />
      ) : (
        <button type="button" onClick={() => setAdding(true)} className={SHEET_BTN}>+ Añadir mis fotos</button>
      ))}

      <PhotoViewer
        photos={photos}
        start={viewing}
        onClose={() => setViewing(null)}
        onReported={(entryId) => setPhotos((prev) => prev.filter((p) => p.entryId !== entryId))}
      />
    </SheetSection>
  )
}

function AddPhotos({ event, onCancel, onDone }: { event: EventResponse; onCancel: () => void; onDone: () => void }) {
  const [files, setFiles] = useState<File[]>([])
  const [shared, setShared] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  // La entrada del diario se crea una sola vez, aunque haya que reintentar la subida.
  const entryId = useRef<string | null>(null)

  async function save() {
    setBusy(true)
    setFailed(false)
    let pending = files
    try {
      entryId.current ??= (
        await createJournalEntry({
          eventId: event.id,
          artistName: (event.artists[0]?.name ?? event.title).slice(0, 150),
          date: (event.eventDate ?? new Date().toISOString()).slice(0, 10),
          datePrecision: "EXACT_DATE",
          venueName: event.place,
          city: event.city,
          visibility: shared ? "PUBLIC" : "PRIVATE",
        })
      ).entryId
      for (const file of files) {
        await uploadJournalMedia(entryId.current, "PHOTO", file)
        pending = pending.slice(1)
      }
      onDone()
    } catch {
      // Solo quedan por subir las que faltan.
      setFiles(pending)
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <ConcertPhotos files={files} onChange={setFiles} shared={shared} onSharedChange={setShared} lockShared={failed && entryId.current !== null} disabled={busy} />
      {failed && (
        <p role="alert" className="font-sans text-sm font-bold text-[#c42e00]">
          {files.length === 1 ? "Queda 1 foto" : `Quedan ${files.length} fotos`} sin subir. Inténtalo otra vez.
        </p>
      )}
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={failed ? onDone : onCancel} disabled={busy} className={SHEET_BTN}>{failed ? "Dejarlo así" : "Cancelar"}</button>
        <button type="button" onClick={save} disabled={busy || files.length === 0} className={SHEET_BTN_INVERSE}>{busy ? "Subiendo…" : "Guardar"}</button>
      </div>
    </div>
  )
}
