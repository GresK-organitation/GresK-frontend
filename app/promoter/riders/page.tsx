"use client"

import { SendDialog } from "@/components/promoter/sharing/send-dialog"
import { ShareDialog } from "@/components/promoter/sharing/share-dialog"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
  editorialStatusBadge,
} from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import {
  AttentionStrip,
  FILTER_FIELD,
  ListToolbar,
  RowMenu,
  normalize,
  type AttentionItem,
  type RowAction,
} from "@/components/promoter/list-toolbar"
import { errorMessage, loadFailed, toast } from "@/lib/toast"
import { getMyArtists } from "@/lib/api/artist"
import type { PromoterArtist } from "@/lib/api/types/artist"
import { getShows } from "@/lib/api/show"
import { getMyRiders, getPendingRiders, cloneRider, downloadRiderPdf, setRiderArchived } from "@/lib/api/rider"
import type { PendingRiderResponse, RiderResponse } from "@/lib/api/types/rider"

const DAY_MS = 86_400_000
const UPCOMING_DAYS = 30

type Tab = "all" | "DRAFT" | "PUBLISHED"

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
}

export default function RidersPage() {
  const router = useRouter()

  const [artists, setArtists] = useState<PromoterArtist[]>([])
  const [riders, setRiders] = useState<RiderResponse[]>([])
  const [pending, setPending] = useState<PendingRiderResponse[]>([])
  /** Producción de cada ficha pública, para enlazar el checklist. */
  const [showByEvent, setShowByEvent] = useState<Map<string, string>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [tab, setTab] = useState<Tab>("all")
  const [artistId, setArtistId] = useState("all")
  const [query, setQuery] = useState("")
  const [showArchived, setShowArchived] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ kind: "send" | "share"; rider: RiderResponse } | null>(null)

  useEffect(() => {
    Promise.all([getMyRiders(), getMyArtists()])
      .then(([list, mine]) => {
        setRiders(list)
        setArtists(mine)
      })
      .catch(() => setError("No se pudieron cargar los riders"))
      .finally(() => setLoading(false))
    getPendingRiders().then(setPending).catch(loadFailed("los avisos de riders"))
    getShows()
      .then((shows) =>
        setShowByEvent(new Map(shows.flatMap((s) =>
          s.linkedMarketplaceEventId ? [[s.linkedMarketplaceEventId, s.id] as const] : []))))
      .catch(loadFailed("las producciones"))
  }, [])

  const artistName = (id: string) => artists.find((a) => a.id === id)?.name ?? "Artista"

  const contactOf = (id: string) => {
    const contact = artists.find((a) => a.id === id)?.contact
    return contact?.includes("@") ? contact : null
  }

  async function run(id: string, action: () => Promise<void>, failure: string) {
    setBusyId(id)
    try {
      await action()
    } catch (e) {
      toast.error(errorMessage(e, failure))
    } finally {
      setBusyId(null)
    }
  }

  function actionsFor(rider: RiderResponse): RowAction[] {
    return [
      { label: "Enviar por email", onSelect: () => setDialog({ kind: "send", rider }) },
      { label: "Enlace público", onSelect: () => setDialog({ kind: "share", rider }) },
      {
        label: "Descargar PDF",
        onSelect: () => void run(rider.id, () => downloadRiderPdf(rider.id), "No se pudo descargar el PDF"),
      },
      {
        label: "Duplicar",
        onSelect: () => void run(rider.id, async () => {
          const copy = await cloneRider(rider.id)
          router.push(`/promoter/riders/${copy.id}/edit`)
        }, "No se pudo duplicar el rider"),
      },
      {
        label: rider.archived ? "Recuperar" : "Archivar",
        onSelect: () => void run(rider.id, async () => {
          const updated = await setRiderArchived(rider.id, !rider.archived)
          setRiders((prev) => prev.map((r) => (r.id === rider.id ? updated : r)))
        }, "No se pudo archivar el rider"),
      },
    ]
  }

  const attention = useMemo<AttentionItem[]>(() => {
    const unconfirmed: AttentionItem[] = pending.map((p) => {
      const showId = showByEvent.get(p.eventId)
      return {
        id: `check-${p.eventId}`,
        title: p.eventTitle,
        detail: `${p.unconfirmedRequiredCount} de ${p.totalRequiredCount} necesidades obligatorias sin confirmar · ${formatDate(p.eventDate)}`,
        href: showId ? `/promoter/shows/${showId}?tab=tecnica` : `/promoter/riders/${p.riderId}/edit`,
        cta: "Confirmar",
      }
    })
    const withRider = new Set(riders.filter((r) => !r.archived).map((r) => r.artistId))
    const missing: AttentionItem[] = artists.flatMap((a) => {
      if (withRider.has(a.id) || !a.nextGig) return []
      const days = (new Date(a.nextGig.date).getTime() - Date.now()) / DAY_MS
      if (days < 0 || days > UPCOMING_DAYS) return []
      return [{
        id: `missing-${a.id}`,
        title: a.name,
        detail: `Sin rider y actúa el ${formatDate(a.nextGig.date)}`,
        href: `/promoter/riders/new?new=1&artistId=${a.id}`,
        cta: "Crear rider",
      }]
    })
    return [...unconfirmed, ...missing]
  }, [pending, showByEvent, artists, riders])

  const matching = useMemo(() => {
    const q = normalize(query.trim())
    return riders.filter((r) => {
      if (!showArchived && r.archived) return false
      if (artistId !== "all" && r.artistId !== artistId) return false
      return !q || normalize(`${r.name} ${artists.find((a) => a.id === r.artistId)?.name ?? ""}`).includes(q)
    })
  }, [riders, artists, artistId, query, showArchived])

  const filtered = tab === "all" ? matching : matching.filter((r) => r.status === tab)

  return (
    <PromoterPage>
      <EditorialPageTitle
        eyebrow="Panel de promotora"
        title="Riders"
        help={<HelpTip term="rider" />}
        description="Lo que cada artista necesita para tocar. Prepáralo una vez y reutilízalo en cada show."
        action={<Link href="/promoter/riders/new?new=1" className={EDITORIAL_BTN_INVERSE}>+ Nuevo rider</Link>}
      />

      {loading && (
        <div className="space-y-4">
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
      )}

      {error && <EmptyBlock title={error} />}

      {!loading && !error && <AttentionStrip items={attention} />}

      {!loading && !error && riders.length === 0 && (
        <EmptyBlock
          title="Sin riders"
          description="Elige un artista, apunta lo que necesita, márcalo como listo y vincúlalo a un show para ir confirmando cada cosa."
          action={{ label: "+ Crear rider", href: "/promoter/riders/new?new=1" }}
        />
      )}

      {!loading && !error && riders.length > 0 && (
        <>
          <ListToolbar<Tab>
            tabs={[
              { id: "all", label: "Todos", count: matching.length },
              { id: "DRAFT", label: "Borrador", count: matching.filter((r) => r.status === "DRAFT").length },
              { id: "PUBLISHED", label: "Listo", count: matching.filter((r) => r.status === "PUBLISHED").length },
            ]}
            tab={tab}
            onTab={setTab}
            query={query}
            onQuery={setQuery}
            searchLabel="Buscar por artista o nombre del rider"
            activeFilters={Number(artistId !== "all") + Number(showArchived)}
            onClearFilters={() => { setArtistId("all"); setShowArchived(false) }}
          >
            <select aria-label="Filtrar por artista" value={artistId} onChange={(e) => setArtistId(e.target.value)} className={FILTER_FIELD}>
              <option value="all">Todos los artistas</option>
              {artists.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm text-black">
              <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="accent-black" />
              Ver archivados
            </label>
          </ListToolbar>

          {filtered.length === 0 ? (
            <EmptyBlock title="Sin resultados" description="Ningún rider coincide con la búsqueda o los filtros. Los archivados se ven desde «Filtros»." />
          ) : (
            <ul className="space-y-3">
              {filtered.map((rider) => {
                const ready = rider.status === "PUBLISHED"
                const title = `${artistName(rider.artistId)} · ${rider.name}`
                return (
                  <li key={rider.id} className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${EDITORIAL_CARD}`}>
                    <div className="min-w-0 flex-1">
                      <span className={editorialStatusBadge(ready ? "success" : "neutral")}>{ready ? "Listo" : "Borrador"}</span>
                      {rider.archived && <span className={`ml-2 ${editorialStatusBadge("neutral")}`}>Archivado</span>}
                      <Link href={`/promoter/riders/${rider.id}/edit`} className="mt-1 block text-base font-black text-black hover:underline">
                        {title}
                      </Link>
                      <p className="mt-0.5 text-xs text-black/65">
                        {rider.lineItems.length} ítem{rider.lineItems.length === 1 ? "" : "s"} · Actualizado {formatDate(rider.updatedAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Link href={`/promoter/riders/${rider.id}/edit`} className={ready ? EDITORIAL_BTN : EDITORIAL_BTN_INVERSE}>
                        {ready ? "Abrir" : "Completar"}
                      </Link>
                      <RowMenu label={title} actions={actionsFor(rider)} busy={busyId === rider.id} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      {dialog?.kind === "send" && (
        <SendDialog
          kind="rider"
          id={dialog.rider.id}
          defaultTo={contactOf(dialog.rider.artistId)}
          defaultSubject={`Rider ${dialog.rider.name} · ${artistName(dialog.rider.artistId)}`.slice(0, 200)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "share" && <ShareDialog kind="rider" id={dialog.rider.id} onClose={() => setDialog(null)} />}
    </PromoterPage>
  )
}
