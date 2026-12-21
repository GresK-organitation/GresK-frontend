"use client"

import { useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import { reportJournalEntry } from "@/lib/api/journal"
import { photoUrl } from "@/lib/utils/image"
import type { Photo } from "./model"

/** Fotos de tu gente a pantalla completa y en color, con opción de reportar. */
export function PhotoViewer({ photos, start, onClose, onReported }: {
  photos: Photo[]
  /** Índice por el que se abre; `null` = cerrado. */
  start: number | null
  onClose: () => void
  onReported: (entryId: string) => void
}) {
  return (
    <Dialog.Root open={start !== null} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[61] mx-auto flex max-w-md flex-col bg-black text-white outline-none">
          {start !== null && <Screen photos={photos} start={start} onClose={onClose} onReported={onReported} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function Screen({ photos, start, onClose, onReported }: {
  photos: Photo[]
  start: number
  onClose: () => void
  onReported: (entryId: string) => void
}) {
  const [index, setIndex] = useState(start)
  const [report, setReport] = useState<"idle" | "asking" | "sending" | "sent" | "error">("idle")
  const photo = photos[Math.min(index, photos.length - 1)]

  const move = (step: number) => {
    setReport("idle")
    setIndex((i) => (i + step + photos.length) % photos.length)
  }

  async function send() {
    setReport("sending")
    try {
      await reportJournalEntry(photo.entryId)
      setReport("sent")
    } catch {
      setReport("error")
    }
  }

  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") move(1)
        if (e.key === "ArrowLeft") move(-1)
      }}
    >
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <Dialog.Title className="truncate font-sans text-sm font-bold text-white!">{photo.own ? "Tu foto" : `Foto de ${photo.authorName}`}</Dialog.Title>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="flex h-11 w-11 shrink-0 items-center justify-center">
          <X className="h-6 w-6" aria-hidden />
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        {report === "sent" ? (
          <p className="flex h-full items-center justify-center px-8 text-center font-sans text-sm">
            Reporte enviado. Ya no verás estas fotos mientras las revisamos.
          </p>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl(photo.url, { w: 1080 })!} alt={`Foto de ${photo.authorName}`} className="h-full w-full object-contain" />
        )}
        {photos.length > 1 && report !== "sent" && (
          <>
            <button type="button" onClick={() => move(-1)} aria-label="Foto anterior" className="absolute left-0 top-1/2 flex h-14 w-11 -translate-y-1/2 items-center justify-center bg-black/60">
              <ChevronLeft className="h-6 w-6" aria-hidden />
            </button>
            <button type="button" onClick={() => move(1)} aria-label="Foto siguiente" className="absolute right-0 top-1/2 flex h-14 w-11 -translate-y-1/2 items-center justify-center bg-black/60">
              <ChevronRight className="h-6 w-6" aria-hidden />
            </button>
          </>
        )}
      </div>

      <div className="flex min-h-20 flex-col justify-center gap-2 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        {report === "sent" ? (
          <button
            type="button"
            onClick={() => {
              onClose()
              onReported(photo.entryId)
            }}
            className="min-h-12 bg-white font-sans text-sm font-black text-black"
          >
            Entendido
          </button>
        ) : report === "idle" ? (
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-xs">{Math.min(index, photos.length - 1) + 1} / {photos.length}</p>
            {!photo.own && (
              <button type="button" onClick={() => setReport("asking")} className="min-h-12 border border-white px-4 font-sans text-sm">
                Reportar
              </button>
            )}
          </div>
        ) : (
          <>
            <p role="status" className="font-sans text-sm">
              {report === "error" ? "No se pudo enviar. Inténtalo de nuevo." : `¿Reportar esta foto? ${photo.authorName} no sabrá que has sido tú.`}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={send} disabled={report === "sending"} className="min-h-12 flex-1 bg-[#FF3B00] font-sans text-sm font-black text-black disabled:opacity-60">
                {report === "sending" ? "Enviando…" : "Reportar"}
              </button>
              <button type="button" onClick={() => setReport("idle")} className="min-h-12 flex-1 border border-white font-sans text-sm font-bold">
                Cancelar
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/** Miniaturas de las fotos que no van en grande. */
export function Thumbnails({ photos, from, onOpen }: { photos: Photo[]; from: number; onOpen: (index: number) => void }) {
  const rest = photos.slice(from)
  if (rest.length === 0) return null
  return (
    <ul className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
      {rest.map((p, i) => (
        <li key={p.id} className="shrink-0">
          <button type="button" onClick={() => onOpen(from + i)} aria-label={`Ver foto de ${p.authorName}`} className="block h-20 w-20 overflow-hidden bg-[#2b2b2b]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(p.url, { w: 240, ar: "1:1" })!} alt="" loading="lazy" className="h-full w-full object-cover grayscale" />
          </button>
        </li>
      ))}
    </ul>
  )
}
