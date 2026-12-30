"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react"
import { reorderListItems, removeListItem } from "@/lib/api/curation"
import type { CuratedListItem } from "@/lib/api/types/curation"

export interface ResolvedListItem {
  item: CuratedListItem
  title: string
  subtitle?: string
}

interface Props {
  listId: string
  items: ResolvedListItem[]
  isOwner: boolean
  onChange: (items: CuratedListItem[]) => void
}

export function ReorderItemsPanel({ listId, items, isOwner, onChange }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= items.length || busy) return
    const reordered = [...items]
    ;[reordered[index], reordered[target]] = [reordered[target], reordered[index]]
    setBusy(true)
    setError(null)
    try {
      const res = await reorderListItems(listId, { itemIds: reordered.map((r) => r.item.itemId) })
      onChange(res.items)
    } catch {
      setError("Error al reordenar. Inténtalo de nuevo.")
    } finally {
      setBusy(false)
    }
  }

  async function remove(itemId: string) {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await removeListItem(listId, itemId)
      onChange(items.filter((r) => r.item.itemId !== itemId).map((r) => r.item))
    } catch {
      setError("Error al quitar el elemento.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      {error && <p className="mb-3 text-xs font-semibold text-red-600">{error}</p>}
      <div className="space-y-2">
        {items.map((r, i) => (
          <div key={r.item.itemId} className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-50 text-xs font-bold text-gray-500">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-black">{r.title}</p>
              {r.subtitle && <p className="truncate text-xs text-gray-500">{r.subtitle}</p>}
            </div>
            {isOwner && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  aria-label="Subir"
                  onClick={() => move(i, -1)}
                  disabled={i === 0 || busy}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 text-gray-500 hover:border-black hover:text-black disabled:opacity-30"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button
                  aria-label="Bajar"
                  onClick={() => move(i, 1)}
                  disabled={i === items.length - 1 || busy}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 text-gray-500 hover:border-black hover:text-black disabled:opacity-30"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button
                  aria-label="Quitar de la lista"
                  onClick={() => remove(r.item.itemId)}
                  disabled={busy}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 text-gray-500 hover:border-black hover:text-red-600 disabled:opacity-30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
