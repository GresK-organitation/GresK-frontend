"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import type { AttendedEventResponse } from "@/lib/api/reviews"
import { getMyJournalEntries, type JournalEntryResponse } from "@/lib/api/journal"

const MAX_PENDING_SHOWN = 5

function fmtDate(iso: string | null): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString("es-ES", { day: "2-digit", month: "short" }).toUpperCase()
}

/** Sección desplegable (deslizar hacia abajo): cabecera tocable + contenido animado con grid-rows. */
function Collapsible({
  index,
  title,
  badge,
  open,
  onToggle,
  children,
}: {
  index: string
  title: string
  badge?: string
  open: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  const id = `activity-${index}`
  return (
    <section className="border border-black bg-white">
      <button
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={id}
        className={`flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors ${
          open ? "bg-black text-white" : "bg-white text-black hover:bg-[#F4F1EA]"
        }`}
      >
        <span className="font-sans text-xl font-black uppercase tracking-tight">
          <span className="text-[#FF3B00]">{index}</span> / {title}
        </span>
        <span className="flex shrink-0 items-center gap-3">
          {badge && (
            <span className="bg-[#FF3B00] px-2 py-1 font-mono text-[10px] font-black uppercase tracking-widest text-black">
              {badge}
            </span>
          )}
          <span className="font-mono text-lg font-bold leading-none">{open ? "−" : "+"}</span>
        </span>
      </button>
      <div
        id={id}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="border-t border-black">{children}</div>
        </div>
      </div>
    </section>
  )
}

/**
 * Panel "Resumen" del perfil: eventos (con los pendientes de valorar) y diario
 * (con acceso a crear una entrada), como secciones que se despliegan hacia abajo.
 */
export function ActivitySummary({
  events,
  loading,
  pendingRequests,
  isPrivate,
}: {
  events: AttendedEventResponse[] | null
  loading: boolean
  pendingRequests: number
  isPrivate: boolean
}) {
  const [entry, setEntry] = useState<JournalEntryResponse | null>(null)
  const [entryCount, setEntryCount] = useState(0)
  const [entryLoading, setEntryLoading] = useState(true)
  const [eventsOpen, setEventsOpen] = useState<boolean | null>(null) // null = decidir al cargar
  const [diaryOpen, setDiaryOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    getMyJournalEntries({ page: 0, size: 1 })
      .then((res) => {
        if (cancelled) return
        setEntry(res.content[0] ?? null)
        setEntryCount(res.totalElements)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setEntryLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const pending = (events ?? [])
    .filter((e) => e.pending)
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
  // Abierto por defecto si hay algo que valorar; el usuario puede cambiarlo.
  const isEventsOpen = eventsOpen ?? pending.length > 0

  return (
    <div className="space-y-4">
      {isPrivate && pendingRequests > 0 && (
        <Link
          href="/perfil/social?tab=requests"
          className="flex items-center justify-between border border-black bg-white px-5 py-4 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-[#FF3B00]"
        >
          <span>
            Tienes {pendingRequests} solicitud{pendingRequests === 1 ? "" : "es"} de seguimiento
          </span>
          <span>-&gt;</span>
        </Link>
      )}

      <Collapsible
        index="01"
        title="Eventos"
        badge={pending.length > 0 ? `${pending.length} por valorar` : undefined}
        open={isEventsOpen}
        onToggle={() => setEventsOpen(!isEventsOpen)}
      >
        {loading ? (
          <div className="p-4">
            <SkeletonBlock className="h-24" />
          </div>
        ) : pending.length === 0 ? (
          <div className="p-4">
            <EmptyBlock
              title="Todo valorado"
              description={
                (events ?? []).length === 0
                  ? "Cuando asistas a un evento aparecerá aquí."
                  : "No tienes eventos pendientes de valorar."
              }
            />
          </div>
        ) : (
          <ul>
            {pending.slice(0, MAX_PENDING_SHOWN).map((e) => (
              <li key={e.ticketId} className="border-b border-black last:border-b-0">
                <Link
                  href={`/my-events/${e.ticketId}/review`}
                  className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-black"
                >
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden border border-black bg-[#F4F1EA]">
                    {e.coverImageUrl && (
                      <Image
                        src={e.coverImageUrl}
                        alt={e.title}
                        fill
                        className="object-cover grayscale"
                        onError={(ev) => {
                          ev.currentTarget.style.display = "none"
                        }}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50 group-hover:text-white/60">
                      {fmtDate(e.date)}
                      {e.venue ? ` · ${e.venue}` : ""}
                    </p>
                    <p className="truncate font-sans text-sm font-black uppercase text-black group-hover:text-white">
                      {e.title}
                    </p>
                  </div>
                  <span className="shrink-0 bg-[#FF3B00] px-2 py-1 text-center font-mono text-[10px] font-black uppercase leading-tight tracking-widest text-black">
                    Valorar
                    <br />
                    +50 pts
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {!loading && (
          <Link
            href="/my-events"
            className="flex items-center justify-between border-t border-black px-5 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-[#F4F1EA]"
          >
            <span>
              {pending.length > MAX_PENDING_SHOWN
                ? `[ Ver ${pending.length - MAX_PENDING_SHOWN} más y todos mis eventos ]`
                : "[ Ver todos mis eventos ]"}
            </span>
            <span>-&gt;</span>
          </Link>
        )}
      </Collapsible>

      <Collapsible
        index="02"
        title="Mi diario"
        badge={!entryLoading && entryCount > 0 ? `${entryCount}` : undefined}
        open={diaryOpen}
        onToggle={() => setDiaryOpen((o) => !o)}
      >
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap gap-2">
            <Link href="/journal/new" className={`${EDITORIAL_BTN_INVERSE} flex-1`}>
              [ + Nueva entrada ]
            </Link>
            <Link href="/journal/import" className={EDITORIAL_BTN}>
              [ Importar ]
            </Link>
          </div>

          {entryLoading ? (
            <SkeletonBlock className="h-20" />
          ) : entry ? (
            <Link
              href={`/journal/${entry.entryId}`}
              className="group block border border-black bg-white p-4 transition-colors hover:bg-black"
            >
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50 group-hover:text-white/60">
                Última entrada · {fmtDate(entry.date)}
                {entry.venueName ? ` · ${entry.venueName}` : ""}
              </p>
              <p className="mt-1 font-sans text-base font-black uppercase leading-tight text-black group-hover:text-white">
                {entry.artistName ?? "Concierto"}
              </p>
              {entry.notes && (
                <p className="mt-1 line-clamp-2 font-mono text-xs text-black/60 group-hover:text-white/70">
                  &ldquo;{entry.notes}&rdquo;
                </p>
              )}
            </Link>
          ) : (
            <EmptyBlock title="Diario vacío" description="Documenta tu primer concierto." />
          )}
        </div>
        {entryCount > 0 && (
          <Link
            href="/journal"
            className="flex items-center justify-between border-t border-black px-5 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-[#F4F1EA]"
          >
            <span>[ Ver todo el diario ]</span>
            <span>-&gt;</span>
          </Link>
        )}
      </Collapsible>
    </div>
  )
}
