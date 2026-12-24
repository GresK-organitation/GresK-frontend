"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { X } from "lucide-react"
import * as Dialog from "@radix-ui/react-dialog"
import { reportJournalEntry } from "@/lib/api/journal"
import { photoUrl } from "@/lib/utils/image"
import { PersonAvatar } from "./person-avatar"
import { ago, rating, shortDate, type Person, type StoryItem } from "./model"

const seenKey = (owner: string) => `gresk_stories_seen:${owner}`

function readSeen(owner: string): Set<string> {
  try {
    return new Set<string>(JSON.parse(localStorage.getItem(seenKey(owner)) ?? "[]"))
  } catch {
    return new Set()
  }
}

/** Fila de avatares con novedades; tocar uno abre lo último suyo a pantalla completa. */
export function Stories({ people, owner, onReported }: {
  people: Person[]
  owner: string
  onReported: (entryId: string) => void
}) {
  const [seen, setSeen] = useState<Set<string>>(new Set())
  // El orden (sin ver primero) se fija al entrar para que los avatares no salten mientras miras.
  const [order, setOrder] = useState<string[]>([])
  const [open, setOpen] = useState<{ person: string; index: number } | null>(null)

  useEffect(() => {
    const stored = readSeen(owner)
    setSeen(stored)
    const unseen = (p: Person) => p.items.some((i) => !stored.has(i.key))
    setOrder([...people].sort((a, b) => Number(unseen(b)) - Number(unseen(a))).map((p) => p.id))
    // Solo al cambiar de usuario o de gente, no con cada reporte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, people.length])

  const ordered = [...people].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
  const person = ordered.find((p) => p.id === open?.person) ?? null
  const item = person?.items[Math.min(open?.index ?? 0, person.items.length - 1)] ?? null

  useEffect(() => {
    if (!item || seen.has(item.key)) return
    const next = new Set(seen).add(item.key)
    setSeen(next)
    try {
      localStorage.setItem(seenKey(owner), JSON.stringify([...next].slice(-500)))
    } catch {
      // sin almacenamiento: "visto" dura solo la sesión
    }
  }, [item, seen, owner])

  /** Al abrir se empieza por lo primero sin ver. */
  const startAt = (p: Person) => Math.max(p.items.findIndex((i) => !seen.has(i.key)), 0)

  const next = () => {
    if (!person || !open) return
    if (open.index + 1 < person.items.length) return setOpen({ person: person.id, index: open.index + 1 })
    const following = ordered[ordered.indexOf(person) + 1]
    setOpen(following ? { person: following.id, index: 0 } : null)
  }

  const previous = () => {
    if (!person || !open) return
    if (open.index > 0) return setOpen({ person: person.id, index: open.index - 1 })
    const before = ordered[ordered.indexOf(person) - 1]
    if (before) setOpen({ person: before.id, index: before.items.length - 1 })
  }

  if (people.length === 0) return null

  return (
    <section aria-label="Historias de tu gente">
      <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 [scrollbar-width:none] md:-mx-8 md:px-8">
        {ordered.map((p) => {
          const fresh = p.items.some((i) => !seen.has(i.key))
          return (
            <li key={p.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setOpen({ person: p.id, index: startAt(p) })}
                aria-label={`Ver lo último de ${p.name}${fresh ? " (sin ver)" : ""}`}
                className="flex w-16 flex-col items-center gap-1.5"
              >
                <span className={`rounded-full! border-solid p-0.5 ${fresh ? "border-[3px] border-[#FF3B00]" : "border border-black/40"}`}>
                  <PersonAvatar name={p.name} url={p.avatarUrl} className="h-12 w-12 text-sm" />
                </span>
                <span className="w-full truncate font-sans text-xs font-bold text-black">{p.name.split(" ")[0]}</span>
              </button>
            </li>
          )
        })}
      </ul>

      <Dialog.Root open={!!item} onOpenChange={(v) => !v && setOpen(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[60] bg-black" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-[61] mx-auto flex max-w-md flex-col bg-black text-white outline-none"
          >
            {person && item && open && (
              <StoryScreen
                key={item.key}
                person={person}
                item={item}
                index={Math.min(open.index, person.items.length - 1)}
                onNext={next}
                onPrevious={previous}
                onClose={() => setOpen(null)}
                onReported={(entryId) => {
                  setOpen(null)
                  onReported(entryId)
                }}
              />
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  )
}

const KIND_LABEL = { review: "Ha reseñado", photo: "Ha subido una foto", video: "Ha subido un vídeo" }

function StoryScreen({ person, item, index, onNext, onPrevious, onClose, onReported }: {
  person: Person
  item: StoryItem
  index: number
  onNext: () => void
  onPrevious: () => void
  onClose: () => void
  onReported: (entryId: string) => void
}) {
  const [report, setReport] = useState<"idle" | "asking" | "sending" | "sent" | "error">("idle")
  const [muted, setMuted] = useState(true)
  const touchStart = useRef<number | null>(null)

  async function sendReport() {
    setReport("sending")
    try {
      await reportJournalEntry(item.entryId!)
      setReport("sent")
    } catch {
      setReport("error")
    }
  }

  return (
    <div
      className="flex min-h-0 flex-1 touch-none select-none flex-col"
      onTouchStart={(e) => (touchStart.current = e.touches[0].clientY)}
      onTouchEnd={(e) => {
        if (touchStart.current !== null && e.changedTouches[0].clientY - touchStart.current > 80) onClose()
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") onNext()
        if (e.key === "ArrowLeft") onPrevious()
      }}
    >
      <Dialog.Title className="sr-only">Historia de {person.name}</Dialog.Title>

      <div className="flex gap-1 px-3 pt-3" aria-hidden>
        {person.items.map((i, n) => (
          <span key={i.key} className={`h-[3px] flex-1 ${n <= index ? "bg-white" : "bg-white/25"}`} />
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <Link href={`/perfil/${person.id}?name=${encodeURIComponent(person.name)}`} className="flex min-w-0 items-center gap-2.5">
          <PersonAvatar name={person.name} url={person.avatarUrl} className="h-9 w-9 text-xs" />
          <span className="truncate font-sans text-sm">
            <strong>{person.name}</strong> <span className="text-white/65">{ago(item.createdAt)}</span>
          </span>
        </Link>
        <button type="button" onClick={onClose} aria-label="Cerrar historia" className="flex h-11 w-11 shrink-0 items-center justify-center">
          <X className="h-6 w-6" aria-hidden />
        </button>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#151515]">
        {report === "sent" ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
            <p className="font-sans text-xl font-black">Reporte enviado</p>
            <p className="font-sans text-sm text-white/75">Ya no verás este contenido mientras lo revisamos.</p>
          </div>
        ) : item.kind === "review" ? (
          <div className="flex h-full flex-col justify-center gap-4 px-6">
            <Caption item={item} large />
            <p className="font-mono text-xl font-bold">{rating(item.rating ?? 0)} / 5</p>
          </div>
        ) : (
          <>
            {item.kind === "video" ? (
              <video src={item.mediaUrl!} autoPlay loop muted={muted} playsInline className="h-full w-full object-contain" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl(item.mediaUrl, { w: 1080 })!} alt={`Foto de ${person.name}: ${item.title}`} className="h-full w-full object-contain" />
            )}
            <div className="absolute inset-x-0 bottom-0 bg-black/80 px-4 py-4">
              <Caption item={item} />
            </div>
          </>
        )}

        {report !== "sent" && (
          <>
            <button type="button" onClick={onPrevious} aria-label="Anterior" className="absolute inset-y-0 left-0 w-1/3" />
            <button type="button" onClick={onNext} aria-label="Siguiente" className="absolute inset-y-0 right-0 w-2/3" />
          </>
        )}

        {item.kind === "video" && report !== "sent" && (
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-pressed={!muted}
            className="absolute right-3 top-3 min-h-11 bg-white px-3 font-mono text-[11px] font-bold uppercase text-black"
          >
            {muted ? "Activar sonido" : "Silenciar"}
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2.5 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        {report === "sent" ? (
          <button type="button" onClick={() => onReported(item.entryId!)} className="min-h-12 bg-white font-sans text-sm font-black text-black">
            Entendido
          </button>
        ) : report !== "idle" ? (
          <>
            <p className="font-sans text-sm" role="status">
              {report === "error" ? "No se pudo enviar. Inténtalo de nuevo." : `¿Reportar este contenido? ${person.name} no sabrá que has sido tú.`}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={sendReport} disabled={report === "sending"} className="min-h-12 flex-1 bg-[#FF3B00] font-sans text-sm font-black text-black disabled:opacity-60">
                {report === "sending" ? "Enviando…" : "Reportar"}
              </button>
              <button type="button" onClick={() => setReport("idle")} className="min-h-12 flex-1 border border-white font-sans text-sm font-bold">
                Cancelar
              </button>
            </div>
          </>
        ) : (
          <div className="flex min-h-12 items-center gap-2">
            {item.eventId ? (
              <Link href={`/events/${item.eventId}`} className="flex min-h-12 flex-1 items-center justify-center bg-white font-sans text-sm font-black text-black!">
                Ver evento
              </Link>
            ) : (
              <p className="flex-1 font-mono text-[11px] uppercase text-white/65">Sin ficha de evento</p>
            )}
            {item.entryId && (
              <button type="button" onClick={() => setReport("asking")} className="min-h-12 border border-white px-4 font-sans text-sm">
                Reportar
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function Caption({ item, large = false }: { item: StoryItem; large?: boolean }) {
  const where = [item.place, shortDate(item.date)].filter(Boolean).join(" · ")
  return (
    <div className="flex flex-col gap-1.5">
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00]">{KIND_LABEL[item.kind]}</p>
      <h2 className={`font-sans font-black uppercase leading-none text-white! ${large ? "text-4xl!" : "text-2xl!"}`}>{item.title}</h2>
      {where && <p className="font-mono text-xs uppercase text-white/75">{where}</p>}
      {item.text && (
        <p className={`font-sans leading-snug ${large ? "mt-3 text-2xl font-bold" : "line-clamp-4 text-sm"}`}>
          {large ? `“${item.text}”` : item.text}
        </p>
      )}
    </div>
  )
}
