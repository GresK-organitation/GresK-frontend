"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { getFollowedTastemakers, getTastemaker, unfollowTastemaker, TASTEMAKER_TYPE_LABELS } from "@/lib/api/tastemaker"
import type { TastemakerResponse } from "@/lib/api/types/tastemaker"

export function FollowedCreators() {
  const [followed, setFollowed] = useState<TastemakerResponse[]>([])
  const [followedLoading, setFollowedLoading] = useState(true)
  const [unfollowingId, setUnfollowingId] = useState<string | null>(null)

  useEffect(() => {
    setFollowedLoading(true)
    getFollowedTastemakers()
      .then((ids) => Promise.all(ids.map((tid) => getTastemaker(tid).catch(() => null))))
      .then((list) => setFollowed(list.filter((t): t is TastemakerResponse => t !== null)))
      .catch(() => setFollowed([]))
      .finally(() => setFollowedLoading(false))
  }, [])

  async function handleUnfollow(id: string) {
    setUnfollowingId(id)
    try {
      await unfollowTastemaker(id)
      setFollowed((prev) => prev.filter((t) => t.id !== id))
    } catch {
      alert("Error al dejar de seguir al creador")
    } finally {
      setUnfollowingId(null)
    }
  }

  return (
    <section>
      <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Creadores que sigues</p>
      {followedLoading ? (
        <p className="py-8 text-center text-sm font-semibold text-gray-500">Cargando…</p>
      ) : followed.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-300 bg-gray-50 py-12 text-center">
          <p className="text-sm font-bold text-black">Todavía no sigues a ningún creador</p>
          <p className="mt-1 text-xs text-gray-500">
            Encuentra creadores desde sus recomendaciones en{" "}
            <Link href="/feed" className="font-bold text-black underline">Inicio</Link>.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {followed.map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-3 rounded-3xl border border-gray-200 bg-white p-4">
              <Link href={`/tastemakers/${t.id}`} className="min-w-0">
                <p className="truncate text-sm font-black text-black">{t.displayName}</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
                  {TASTEMAKER_TYPE_LABELS[t.type]}
                </p>
              </Link>
              <button
                disabled={unfollowingId === t.id}
                onClick={() => handleUnfollow(t.id)}
                className="shrink-0 rounded-full border border-gray-300 px-3.5 py-1.5 text-xs font-bold text-gray-700 hover:border-black hover:text-black disabled:opacity-50"
              >
                {unfollowingId === t.id ? "…" : "Dejar de seguir"}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
