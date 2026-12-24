"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ChevronLeft, Lock, Pencil, Plus, Trash2, Users } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import {
  getCuratedList,
  deleteCuratedList,
  followList,
  getListFollowers,
  unfollowList,
  type CuratedListResponse,
  type CuratedListItem,
} from "@/lib/api/curated-lists"
import { getJournalEntry } from "@/lib/api/journal"
import { Navbar } from "@/components/dashboard/navbar"
import { FollowToggle } from "@/components/social/follow-toggle"
import { CreateListModal } from "@/components/lists/create-list-modal"
import { AddItemModal } from "@/components/lists/add-item-modal"
import { ReorderItemsPanel, type ResolvedListItem } from "@/components/lists/reorder-items-panel"

export default function CuratedListDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { accountId } = useAuth()
  const [list, setList] = useState<CuratedListResponse | null>(null)
  const [resolvedItems, setResolvedItems] = useState<ResolvedListItem[]>([])
  const [followerCount, setFollowerCount] = useState(0)
  const [isFollowing, setIsFollowing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showEdit, setShowEdit] = useState(false)
  const [showAddItem, setShowAddItem] = useState(false)

  async function resolveItems(items: CuratedListItem[]) {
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
        // No existe GET /api/v1/reviews/{id} individual en el backend todavía —
        // limitación real documentada en el plan, no un fallo de esta implementación.
        return { item, title: "Reseña verificada", subtitle: "Detalle no disponible" }
      })
    )
    setResolvedItems(resolved.sort((a, b) => a.item.position - b.item.position))
  }

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [l, followers] = await Promise.all([getCuratedList(id), getListFollowers(id, 0, 100)])
      setList(l)
      setFollowerCount(followers.total)
      setIsFollowing(accountId ? followers.content.includes(accountId) : false)
      await resolveItems(l.items)
    } catch {
      setError("No se ha podido cargar la lista.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const isOwner = !!list && !!accountId && list.ownerId === accountId

  async function handleDelete() {
    if (!list || !confirm("¿Borrar esta lista? No se puede deshacer.")) return
    try {
      await deleteCuratedList(list.listId)
      router.push("/lists")
    } catch {
      setError("Error al borrar la lista.")
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <p className="pt-32 text-center text-sm font-semibold text-gray-400">Cargando…</p>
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
            <ReorderItemsPanel listId={list.listId} items={resolvedItems} isOwner={isOwner} onChange={resolveItems} />
          )}
        </div>
      </main>

      {showEdit && (
        <CreateListModal
          list={list}
          onClose={() => setShowEdit(false)}
          onSaved={() => {
            setShowEdit(false)
            load()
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
            load()
          }}
        />
      )}
    </div>
  )
}
