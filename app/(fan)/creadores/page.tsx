"use client"

import { useCallback, useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { Sparkle, Plus, ShieldOff } from "lucide-react"
import { Navbar } from "@/components/navigation/navbar"
import {
  getMyTastemakerProfile,
  getFollowedTastemakers,
  getTastemaker,
  unfollowTastemaker,
  createRecommendation,
  getTastemakerRecommendationsManage,
  publishRecommendation,
  retractRecommendation,
  TASTEMAKER_TYPE_LABELS,
  RECOMMENDATION_TARGET_LABELS,
} from "@/lib/api/tastemaker"
import type { TastemakerResponse, RecommendationResponse, RecommendationTargetType } from "@/lib/api/types/tastemaker"
import { allPages } from "@/lib/api/page"
import { TastemakerTypeBadge, TastemakerStatusBadge } from "@/components/fan/tastemakers/badges"
import { RecommendationCard } from "@/components/fan/tastemakers/recommendation-card"

const TARGET_TYPES: RecommendationTargetType[] = ["EVENT", "ARTIST", "VENUE", "CURATED_LIST"]

const TARGET_ID_HINTS: Record<RecommendationTargetType, string> = {
  EVENT: "UUID del evento (lo encuentras en la URL de su página de detalle)",
  ARTIST: "UUID del artista (lo encuentras en la URL de su ficha en Descubre)",
  VENUE: "UUID del recinto",
  CURATED_LIST: "UUID de la lista curada (lo encuentras en la URL de la lista)",
}

export default function CreadoresPage() {
  const [profile, setProfile] = useState<TastemakerResponse | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileChecked, setProfileChecked] = useState(false)

  const [myRecs, setMyRecs] = useState<RecommendationResponse[]>([])
  const [recsLoading, setRecsLoading] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)

  // Formulario nueva recomendación
  const [targetType, setTargetType] = useState<RecommendationTargetType>("EVENT")
  const [targetId, setTargetId] = useState("")
  const [note, setNote] = useState("")
  const [sponsored, setSponsored] = useState(false)
  const [sponsorName, setSponsorName] = useState("")
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  // Creadores seguidos
  const [followed, setFollowed] = useState<TastemakerResponse[]>([])
  const [followedLoading, setFollowedLoading] = useState(true)
  const [unfollowingId, setUnfollowingId] = useState<string | null>(null)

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

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!profile || !targetId.trim()) return
    if (sponsored && !sponsorName.trim()) {
      setCreateError("Indica el nombre del patrocinador — es obligatorio si activas «patrocinado».")
      return
    }
    setCreating(true)
    setCreateError(null)
    try {
      await createRecommendation({
        targetType,
        targetId: targetId.trim(),
        note: note.trim() || undefined,
        sponsored,
        sponsorName: sponsored ? sponsorName.trim() : undefined,
      })
      setTargetId("")
      setNote("")
      setSponsored(false)
      setSponsorName("")
      fetchMyRecs(profile.id)
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Error al crear la recomendación")
    } finally {
      setCreating(false)
    }
  }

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
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 pb-16 pt-24 md:px-8">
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

            {!revoked && (
              <form onSubmit={handleCreate} className="mb-8 space-y-4 rounded-2xl border border-gray-200 p-6">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gray-500">
                  <Plus className="h-3.5 w-3.5" /> Nueva recomendación
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
                      Tipo de contenido
                    </span>
                    <select
                      value={targetType}
                      onChange={(e) => setTargetType(e.target.value as RecommendationTargetType)}
                      className="w-full rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
                    >
                      {TARGET_TYPES.map((t) => (
                        <option key={t} value={t}>{RECOMMENDATION_TARGET_LABELS[t]}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
                      ID del contenido
                    </span>
                    <input
                      value={targetId}
                      onChange={(e) => setTargetId(e.target.value)}
                      placeholder="UUID"
                      required
                      className="w-full rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-black focus:outline-none focus:border-black"
                    />
                  </label>
                </div>
                <p className="-mt-2 text-[11px] text-gray-500">{TARGET_ID_HINTS[targetType]}</p>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
                    Nota (opcional)
                  </span>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                    className="w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-black focus:outline-none focus:border-black"
                  />
                </label>

                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs font-bold text-black">
                    <input
                      type="checkbox"
                      checked={sponsored}
                      onChange={(e) => setSponsored(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300"
                    />
                    Contenido patrocinado
                  </label>
                </div>
                {sponsored && (
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
                      Nombre del patrocinador
                    </span>
                    <input
                      value={sponsorName}
                      onChange={(e) => setSponsorName(e.target.value)}
                      required={sponsored}
                      className="w-full rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-black focus:outline-none focus:border-black"
                    />
                  </label>
                )}

                {createError && <p className="text-xs font-bold text-red-600">{createError}</p>}

                <button
                  type="submit"
                  disabled={creating || !targetId.trim()}
                  className="rounded-full bg-black px-6 py-2.5 text-sm font-bold uppercase tracking-widest text-white transition-all hover:bg-gray-800 disabled:opacity-50"
                >
                  {creating ? "Creando…" : "Crear borrador"}
                </button>
              </form>
            )}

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

        {/* ── Creadores que sigues ─────────────────────────────────────────── */}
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
      </main>
    </div>
  )
}
