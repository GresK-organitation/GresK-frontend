"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Sparkle, ShieldOff } from "lucide-react"
import { EditorialBackLink } from "@/components/ui/editorial"
import { getMyTastemakerProfile, getTastemakerRecommendationsManage, publishRecommendation, retractRecommendation } from "@/lib/api/tastemaker"
import type { TastemakerResponse, RecommendationResponse } from "@/lib/api/types/tastemaker"
import { allPages } from "@/lib/api/page"
import { TastemakerTypeBadge, TastemakerStatusBadge } from "@/components/fan/tastemakers/badges"
import { FollowedCreators } from "@/components/fan/tastemakers/followed-creators"
import { RecommendationForm } from "@/components/fan/tastemakers/recommendation-form"
import { RecommendationCard } from "@/components/fan/tastemakers/recommendation-card"

export default function CreadoresPage() {
  const [profile, setProfile] = useState<TastemakerResponse | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileChecked, setProfileChecked] = useState(false)

  const [myRecs, setMyRecs] = useState<RecommendationResponse[]>([])
  const [recsLoading, setRecsLoading] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)

  useEffect(() => {
    getMyTastemakerProfile()
      .then(setProfile)
      .catch(() => setProfile(null))
      .finally(() => { setProfileLoading(false); setProfileChecked(true) })
  }, [])

  const fetchMyRecs = useCallback((tastemakerId: string) => {
    setRecsLoading(true)
    allPages((page, size) => getTastemakerRecommendationsManage(tastemakerId, page, size))
      .then(setMyRecs)
      .catch(() => setMyRecs([]))
      .finally(() => setRecsLoading(false))
  }, [])

  useEffect(() => {
    if (profile) fetchMyRecs(profile.id)
  }, [profile, fetchMyRecs])

  async function handlePublish(id: string) {
    if (!profile) return
    setActionId(id)
    try {
      await publishRecommendation(id)
      fetchMyRecs(profile.id)
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error al publicar la recomendación")
    } finally {
      setActionId(null)
    }
  }

  async function handleRetract(id: string) {
    if (!profile) return
    setActionId(id)
    try {
      await retractRecommendation(id)
      fetchMyRecs(profile.id)
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error al retirar la recomendación")
    } finally {
      setActionId(null)
    }
  }

  const revoked = profile?.status === "REVOKED"

  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto max-w-4xl px-4 pb-32 pt-6 md:px-8">
        <EditorialBackLink href="/perfil" label="Perfil" />
        <div className="mb-8">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500">
            <Sparkle className="h-3 w-3" /> Creadores
          </p>
          <h1 className="mt-1 text-3xl font-black md:text-4xl">Tastemakers</h1>
        </div>

        {/* ── Tu perfil de creador ─────────────────────────────────────────── */}
        {!profileLoading && profileChecked && !profile && (
          <div className="mb-12 rounded-3xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center">
            <p className="text-sm font-bold text-black">Todavía no tienes perfil de creador</p>
            <p className="mx-auto mt-1 max-w-md text-xs text-gray-500">
              Los perfiles de creador se asignan por invitación de un administrador —
              no hay registro abierto.
            </p>
          </div>
        )}

        {profile && (
          <section className="mb-12">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-gray-200 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-black text-black">{profile.displayName}</p>
                  <TastemakerTypeBadge type={profile.type} />
                  <TastemakerStatusBadge status={profile.status} />
                </div>
                {profile.bio && <p className="mt-1 text-xs text-gray-500">{profile.bio}</p>}
              </div>
              <Link
                href={`/tastemakers/${profile.id}`}
                className="rounded-full border border-gray-300 px-4 py-2 text-xs font-bold text-black hover:border-black"
              >
                Ver perfil público
              </Link>
            </div>

            {revoked && (
              <p className="mb-6 flex items-center gap-1.5 rounded-2xl bg-gray-50 px-4 py-3 text-xs font-semibold text-gray-600">
                <ShieldOff className="h-3.5 w-3.5 shrink-0" />
                Tu acceso de creador ha sido revocado. Ya no puedes publicar nuevas recomendaciones.
              </p>
            )}

            {!revoked && <RecommendationForm onCreated={() => fetchMyRecs(profile.id)} />}

            <p className="mb-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Tus recomendaciones</p>
            {recsLoading ? (
              <p className="py-8 text-center text-sm font-semibold text-gray-500">Cargando…</p>
            ) : myRecs.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-gray-300 bg-gray-50 py-12 text-center">
                <p className="text-sm font-bold text-black">Todavía no has creado ninguna recomendación</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {myRecs.map((r) => (
                  <div key={r.id} className="flex flex-col gap-2">
                    <RecommendationCard recommendation={r} tastemaker={profile} showTastemaker={false} showStatus />
                    <div className="flex gap-2 px-1">
                      {r.status === "DRAFT" && (
                        <button
                          disabled={actionId === r.id}
                          onClick={() => handlePublish(r.id)}
                          className="rounded-full bg-black px-4 py-1.5 text-xs font-bold text-white hover:bg-gray-800 disabled:opacity-50"
                        >
                          {actionId === r.id ? "…" : "Publicar"}
                        </button>
                      )}
                      {r.status === "PUBLISHED" && (
                        <button
                          disabled={actionId === r.id}
                          onClick={() => handleRetract(r.id)}
                          className="rounded-full border border-gray-300 px-4 py-1.5 text-xs font-bold text-gray-700 hover:border-black hover:text-black disabled:opacity-50"
                        >
                          {actionId === r.id ? "…" : "Retirar"}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        <FollowedCreators />
      </main>
    </div>
  )
}
