"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ChevronLeft, Lock, Pencil, Plus, Trash2, Users } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { getCuratedList, deleteCuratedList, followList, getListFollowers, unfollowList } from "@/lib/api/curation"
import type { CuratedListItem } from "@/lib/api/types/curation"
import { getJournalEntry } from "@/lib/api/journal"
import { Navbar } from "@/components/navigation/navbar"
import { FollowToggle } from "@/components/fan/social/follow-toggle"
import { CreateListModal } from "@/components/fan/lists/create-list-modal"
import { AddItemModal } from "@/components/fan/lists/add-item-modal"
import { ReorderItemsPanel, type ResolvedListItem } from "@/components/fan/lists/reorder-items-panel"
import { useLoad } from "@/hooks/use-load"

async function resolveItems(items: CuratedListItem[]): Promise<ResolvedListItem[]> {
  const resolved = await Promise.all(
    items.map(async (item): Promise<ResolvedListItem> => {
      if (item.entryType === "JOURNAL_ENTRY") {
        try {
          const entry = await getJournalEntry(item.entryId)
          return { item, title: entry.artistName ?? "Entrada de diario", subtitle: entry.date }
        } catch {
          return { item, title: "Entrada no disponible" }
        }
      }
      // El backend no tiene GET /api/v1/reviews/{id}: de una reseña solo se sabe que está verificada.
      return { item, title: "Reseña verificada", subtitle: "Detalle no disponible" }
    }),
  )
  return resolved.sort((a, b) => a.item.position - b.item.position)
}

async function loadList(id: string) {
  const [list, followers] = await Promise.all([getCuratedList(id), getListFollowers(id, 0, 100)])
  return { list, followers, items: await resolveItems(list.items) }
}

export default function CuratedListDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { accountId } = useAuth()
  const { data, loading, error: loadError, reload, setData } = useLoad(id, () => loadList(id))
  const [actionError, setActionError] = useState<string | null>(null)
  const [showEdit, setShowEdit] = useState(false)
  const [showAddItem, setShowAddItem] = useState(false)

  const list = data?.list ?? null
  const resolvedItems = data?.items ?? []
  const followerCount = data?.followers.total ?? 0
  const isFollowing = !!accountId && !!data?.followers.content.includes(accountId)
  const error = loadError ? "No se ha podido cargar la lista." : actionError

  async function handleReorder(items: CuratedListItem[]) {
    const resolved = await resolveItems(items)
    setData((prev) => ({ ...prev, items: resolved }))
  }

  const isOwner = !!list && !!accountId && list.ownerId === accountId

  async function handleDelete() {
    if (!list || !confirm("¿Borrar esta lista? No se puede deshacer.")) return
    try {
      await deleteCuratedList(list.listId)
      router.push("/lists")
    } catch {
      setActionError("Error al borrar la lista.")
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <p className="pt-32 text-center text-sm font-semibold text-gray-500">Cargando…</p>
      </div>
    )
  }

  if (error && !list) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <p className="pt-32 text-center text-sm font-semibold text-red-600">{error}</p>
      </div>
    )
  }

  if (!list) return null

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-24 md:px-8">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/lists"
            aria-label="Volver a las listas"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 hover:border-black"
          >
            <ChevronLeft className="h-5 w-5 text-black" />
          </Link>
          <div className="flex gap-2">
            {isOwner ? (
              <>
                <button
                  onClick={() => setShowEdit(true)}
                  className="flex items-center gap-1.5 rounded-full border border-gray-300 px-4 py-2 text-xs font-bold uppercase tracking-widest text-black hover:border-black"
                >
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </button>
                <button
                  onClick={handleDelete}
                  className="flex items-center gap-1.5 rounded-full border border-gray-300 px-4 py-2 text-xs font-bold uppercase tracking-widest text-gray-500 hover:border-black hover:text-black"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Borrar
                </button>
              </>
            ) : (
              <FollowToggle
                initiallyFollowing={isFollowing}
                follow={() => followList(list.listId)}
                unfollow={() => unfollowList(list.listId)}
              />
            )}
          </div>
        </div>

        {error && <p className="mb-4 text-xs font-semibold text-red-600">{error}</p>}

        <div className="flex items-center gap-3">
          {list.visibility === "PRIVATE" && (
            <span className="flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-gray-500">
              <Lock className="h-2.5 w-2.5" /> Privada
            </span>
          )}
          <span className="flex items-center gap-1 text-xs font-semibold text-gray-500">
            <Users className="h-3.5 w-3.5" /> {followerCount} {followerCount === 1 ? "seguidor" : "seguidores"}
          </span>
        </div>

        <h1 className="mt-2 text-3xl font-black md:text-4xl">{list.title}</h1>
        {list.description && <p className="mt-2 text-sm text-gray-500">{list.description}</p>}

        <div className="mt-8 flex items-center justify-between">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
            {resolvedItems.length} {resolvedItems.length === 1 ? "elemento" : "elementos"}
          </p>
          {isOwner && (
            <button
              onClick={() => setShowAddItem(true)}
              className="flex items-center gap-1.5 rounded-full border border-gray-300 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-black hover:border-black"
            >
              <Plus className="h-3.5 w-3.5" /> Añadir
            </button>
          )}
        </div>

        <div className="mt-4">
          {resolvedItems.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-gray-300 bg-gray-50 py-12 text-center">
              <p className="text-sm text-gray-500">Esta lista todavía no tiene elementos.</p>
            </div>
          ) : (
            <ReorderItemsPanel listId={list.listId} items={resolvedItems} isOwner={isOwner} onChange={handleReorder} />
          )}
        </div>
      </main>

      {showEdit && (
        <CreateListModal
          list={list}
          onClose={() => setShowEdit(false)}
          onSaved={() => {
            setShowEdit(false)
            reload()
          }}
        />
      )}
      {showAddItem && (
        <AddItemModal
          listId={list.listId}
          existingEntryIds={list.items.map((i) => i.entryId)}
          onClose={() => setShowAddItem(false)}
          onAdded={() => {
            setShowAddItem(false)
            reload()
          }}
        />
      )}
    </div>
  )
}
