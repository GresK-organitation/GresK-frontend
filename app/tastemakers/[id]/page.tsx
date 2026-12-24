"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { Sparkle } from "lucide-react"
import { Navbar } from "@/components/dashboard/navbar"
import { AuthModal } from "@/components/auth/auth-modal"
import { useAuth } from "@/lib/auth-context"
import {
  getTastemaker,
  getTastemakerRecommendations,
  followTastemaker,
  getFollowedTastemakers,
  unfollowTastemaker,
  type TastemakerResponse,
  type RecommendationResponse,
} from "@/lib/api/tastemakers"
import { allPages } from "@/lib/api/page"
import { TastemakerTypeBadge, TastemakerStatusBadge } from "@/components/tastemakers/badges"
import { FollowToggle } from "@/components/social/follow-toggle"
import { RecommendationCard } from "@/components/tastemakers/recommendation-card"

export default function TastemakerProfilePage() {
  const { id } = useParams<{ id: string }>()
  const { isReady, isLoggedIn } = useAuth()

  const [tastemaker, setTastemaker] = useState<TastemakerResponse | null>(null)
  const [recommendations, setRecommendations] = useState<RecommendationResponse[]>([])
  const [isFollowing, setIsFollowing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setNotFound(false)
    Promise.all([
      getTastemaker(id).catch(() => null),
      allPages((page, size) => getTastemakerRecommendations(id, page, size)).catch(() => []),
      isLoggedIn ? getFollowedTastemakers().catch(() => []) : Promise.resolve<string[]>([]),
    ])
      .then(([t, recs, followed]) => {
        if (cancelled) return
        if (!t) { setNotFound(true); return }
        setTastemaker(t)
        setRecommendations(recs)
        setIsFollowing(followed.includes(id))
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [id, isLoggedIn])

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <main className="mx-auto max-w-4xl px-4 pt-32 text-center md:px-8">
          <p className="text-sm font-bold uppercase tracking-widest text-gray-400">Cargando…</p>
        </main>
      </div>
    )
  }

  if (notFound || !tastemaker) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <main className="mx-auto max-w-2xl px-4 pt-32 text-center md:px-8">
          <h1 className="text-3xl font-black text-black">Creador no encontrado</h1>
        </main>
      </div>
    )
  }

  const revoked = tastemaker.status === "REVOKED"

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 pb-16 pt-24 md:px-8">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-black text-xl font-black text-white">
              {tastemaker.displayName.substring(0, 1).toUpperCase()}
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500">
                <Sparkle className="h-3 w-3" /> Creador
              </p>
              <h1 className="mt-1 text-3xl font-black md:text-4xl">{tastemaker.displayName}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <TastemakerTypeBadge type={tastemaker.type} />
                <TastemakerStatusBadge status={tastemaker.status} />
              </div>
              {tastemaker.bio && <p className="mt-3 max-w-xl text-sm font-medium text-gray-500">{tastemaker.bio}</p>}
            </div>
          </div>

          {!revoked && isReady && (
            isLoggedIn ? (
              <FollowToggle
                initiallyFollowing={isFollowing}
                follow={() => followTastemaker(tastemaker.id)}
                unfollow={() => unfollowTastemaker(tastemaker.id)}
              />
            ) : (
              <button
                onClick={() => setAuthOpen(true)}
                className="rounded-full bg-black px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-gray-800"
              >
                Seguir
              </button>
            )
          )}
        </div>

        <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Recomendaciones</p>
        {recommendations.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-gray-300 bg-gray-50 py-16 text-center">
            <p className="text-sm font-bold text-black">Todavía no ha publicado recomendaciones</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {recommendations.map((r) => (
              <RecommendationCard key={r.id} recommendation={r} tastemaker={tastemaker} showTastemaker={false} />
            ))}
          </div>
        )}
      </main>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  )
}
