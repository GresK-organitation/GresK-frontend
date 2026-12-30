"use client"

import { Suspense, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EditorialShell, EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import { useAuth } from "@/lib/auth-context"
import { ProfileSettingsSheet } from "@/components/fan/profile/profile-settings-sheet"
import { EditProfileModal, EditGenresModal } from "@/components/fan/profile/edit-profile-modals"
import { ProfileSwipeTabs } from "@/components/fan/profile/profile-swipe-tabs"
import { MusicDnaTab } from "@/components/fan/profile/music-dna-tab"
import { PassportTab } from "@/components/fan/profile/passport-tab"
import { ProfilePoster } from "@/components/fan/profile/poster/profile-poster"
import { ProfileShortcuts } from "@/components/fan/profile/profile-shortcuts"
import { SavedArtists } from "@/components/fan/profile/saved-artists"
import { SharePosterButton } from "@/components/fan/profile/poster/share-poster-button"
import { usePosterData } from "@/hooks/use-poster-data"
import { useNow } from "@/hooks/use-enriched-tickets"
import { getUserDashboard, updateUserProfile } from "@/lib/api/user"
import type { UserDashboardResponse } from "@/lib/api/types/user"
import { getUserAttendedEvents } from "@/lib/api/review"
import type { AttendedEventResponse } from "@/lib/api/types/review"
import { errorMessage, toast } from "@/lib/toast"
import { getFollowStats, setPrivacy, getFollowRequests, getPrivacy } from "@/lib/api/social"
import type { FollowStats } from "@/lib/api/types/social"

// ── Constantes ────────────────────────────────────────────────────────────────

const NEXT_TIER_POINTS: Record<string, number> = {
  FREE:    1000,
  PREMIUM: 1000,
}

const ALL_GENRES = [
  "ROCK", "POP", "TECHNO", "REGGAETON", "HIP_HOP", "HOUSE",
  "INDIE", "METAL", "TRAP", "JAZZ", "CLASSICAL", "FLAMENCO",
  "R_AND_B", "PUNK", "LATIN_JAZZ", "ELECTRONIC", "SURPRISE",
]

const BACK_TABS = ["adn", "pasaporte"] as const

export default function ProfilePageWrapper() {
  return (
    <Suspense
      fallback={
        <EditorialShell>
          <SkeletonBlock className="h-64" />
        </EditorialShell>
      }
    >
      <ProfilePage />
    </Suspense>
  )
}

function ProfilePage() {
  const router = useRouter()
  const { logout } = useAuth()
  const searchParams = useSearchParams()
  const tabParam = searchParams.get("tab")
  // `?tab=adn|pasaporte` = reverso del cartel; sin parámetro = anverso.
  const backTab = BACK_TABS.find((t) => t === tabParam) ?? null

  const [dashboard, setDashboard] = useState<UserDashboardResponse | null>(null)
  const [loading,   setLoading]   = useState(true)

  // Stats derivados de eventos asistidos
  const [events,          setEvents]          = useState<AttendedEventResponse[] | null>(null)
  const [eventsCount,     setEventsCount]     = useState(0)
  const [avgRating,       setAvgRating]       = useState(0)

  // Modales
  const [showSettings,    setShowSettings]    = useState(false)
  const [showEditProfile, setShowEditProfile] = useState(false)
  const [showEditGenres,  setShowEditGenres]  = useState(false)

  // Form editar perfil
  const [editName,   setEditName]   = useState("")
  const [editCity,   setEditCity]   = useState("")
  const [editSaving, setEditSaving] = useState(false)
  const [saveError,  setSaveError]  = useState<string | null>(null)

  const [followStats,     setFollowStats]     = useState<FollowStats | null>(null)
  const [pendingRequests, setPendingRequests] = useState(0)
  const [isPrivate,       setIsPrivate]        = useState(false)
  const [privacySaving,   setPrivacySaving]   = useState(false)

  // Form editar géneros
  const [editGenres,  setEditGenres]  = useState<string[]>([])
  const [genreSaving, setGenreSaving] = useState(false)

  const { poster, loading: posterLoading } = usePosterData(!!dashboard, dashboard?.musicGenres ?? [])
  const now = useNow(3_600_000)
  const year = new Date(now).getFullYear()

  useEffect(() => {
    let cancelled = false
    Promise.all([getUserDashboard(), getUserAttendedEvents()])
      .then(([dash, events]) => {
        if (cancelled) return
        setDashboard(dash)
        setEvents(events)
        setEventsCount(events.length)

        const reviewed = events.filter((e) => !e.pending && e.overallRating > 0)
        if (reviewed.length > 0) {
          const avg = reviewed.reduce((acc, e) => acc + e.overallRating, 0) / reviewed.length
          setAvgRating(avg)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!dashboard?.userId) return
    let cancelled = false
    getFollowStats(dashboard.userId)
      .then((stats) => {
        if (!cancelled) setFollowStats(stats)
      })
      .catch(() => {})
    getPrivacy()
      .then((value) => {
        if (!cancelled) setIsPrivate(value)
      })
      .catch(() => {})
    getFollowRequests()
      .then((reqs) => {
        if (!cancelled) setPendingRequests(reqs.total)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [dashboard?.userId])

  function handleLogout() {
    logout()
    router.push("/")
  }

  async function handleTogglePrivacy(next: boolean) {
    setPrivacySaving(true)
    try {
      await setPrivacy(next)
      setIsPrivate(next)
    } catch (err) {
      toast.error(errorMessage(err, "No se pudo cambiar la privacidad"))
    } finally {
      setPrivacySaving(false)
    }
  }

  function openEditProfile() {
    setShowSettings(false)
    setEditName(dashboard?.name ?? "")
    setEditCity(dashboard?.city ?? "")
    setSaveError(null)
    setShowEditProfile(true)
  }

  function openEditGenres() {
    setShowSettings(false)
    setEditGenres(dashboard?.musicGenres ?? [])
    setSaveError(null)
    setShowEditGenres(true)
  }

  async function handleSaveProfile() {
    if (!dashboard) return
    setEditSaving(true)
    try {
      await updateUserProfile({
        name:        editName,
        description: dashboard.description,
        city:        editCity,
        musicGenres: dashboard.musicGenres,
      })
      setDashboard({ ...dashboard, name: editName, city: editCity })
      setShowEditProfile(false)
    } catch (err) {
      setSaveError(errorMessage(err, "No se ha podido guardar el perfil"))
    } finally {
      setEditSaving(false)
    }
  }

  async function handleSaveGenres() {
    if (!dashboard) return
    setGenreSaving(true)
    try {
      await updateUserProfile({
        name:        dashboard.name,
        description: dashboard.description,
        city:        dashboard.city,
        musicGenres: editGenres,
      })
      setDashboard({ ...dashboard, musicGenres: editGenres })
      setShowEditGenres(false)
    } catch (err) {
      setSaveError(errorMessage(err, "No se han podido guardar los géneros"))
    } finally {
      setGenreSaving(false)
    }
  }

  function toggleGenre(g: string) {
    setEditGenres((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]
    )
  }

  const pendingCount = (events ?? []).filter((e) => e.pending).length

  const front = (
    <div className="animate-[flip-in_0.35s_ease-out] motion-reduce:animate-none">
      {loading ? (
        <SkeletonBlock className="h-96" />
      ) : !dashboard ? (
        <div className="space-y-4">
          <EmptyBlock
            title="No se ha podido cargar tu perfil"
            description="Tu sesión puede haber caducado. Reintenta o vuelve a iniciar sesión."
          />
          <div className="flex gap-2">
            <button onClick={() => window.location.reload()} className={`${EDITORIAL_BTN} flex-1`}>
              [ Reintentar ]
            </button>
            <button
              onClick={handleLogout}
              className={`${EDITORIAL_BTN_INVERSE} flex-1`}
            >
              [ Iniciar sesión ]
            </button>
          </div>
        </div>
      ) : (
        <ProfilePoster
          poster={poster}
          loading={posterLoading}
          name={dashboard.name}
          avatarUrl={dashboard.avatarUrl}
          tier={dashboard.tier}
          year={year}
          eventsCount={eventsCount}
          avgRating={avgRating}
          points={dashboard.points}
          nextTierPoints={NEXT_TIER_POINTS[dashboard.tier] ?? 1000}
          pendingCount={pendingCount}
          followers={followStats?.followersCount}
          following={followStats?.followingCount}
          onOpenSettings={() => setShowSettings(true)}
          onFlip={() => router.replace("/perfil?tab=adn", { scroll: false })}
        />
      )}
      {dashboard && !posterLoading && (
        <SharePosterButton
          poster={poster}
          avatarUrl={dashboard.avatarUrl}
          profile={{
            name: dashboard.name,
            tier: dashboard.tier,
            year,
            eventsCount,
            avgRating,
            points: dashboard.points,
            nextTierPoints: NEXT_TIER_POINTS[dashboard.tier] ?? 1000,
          }}
        />
      )}
      <button
        onClick={() => router.replace("/perfil?tab=adn", { scroll: false })}
        className="mt-3 flex w-full items-center justify-between border-2 border-black bg-white px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
      >
        <span>[ Dar la vuelta ]</span>
        <span className="text-black/60">ADN · Pasaporte</span>
      </button>
      <SavedArtists />
      <ProfileShortcuts />
    </div>
  )

  const back = (
    <div className="animate-[flip-in_0.35s_ease-out] motion-reduce:animate-none">
      <button
        onClick={() => router.replace("/perfil", { scroll: false })}
        className="mb-6 inline-block font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#c42e00]"
      >
        [ &lt;- Volver al cartel ]
      </button>
      <ProfileSwipeTabs
        initialId={backTab ?? "adn"}
        onChange={(id) => router.replace(`/perfil?tab=${id}`, { scroll: false })}
        tabs={[
          { id: "adn", label: "ADN", content: <MusicDnaTab /> },
          { id: "pasaporte", label: "Pasaporte", content: <PassportTab /> },
        ]}
      />
    </div>
  )

  return (
    <EditorialShell>
      {backTab ? back : front}

      {showSettings && (
        <ProfileSettingsSheet
          isPrivate={isPrivate}
          privacySaving={privacySaving}
          pendingRequests={pendingRequests}
          followers={followStats?.followersCount}
          following={followStats?.followingCount}
          onTogglePrivacy={handleTogglePrivacy}
          onEditProfile={openEditProfile}
          onEditGenres={openEditGenres}
          onLogout={handleLogout}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showEditProfile && (
        <EditProfileModal
          name={editName}
          city={editCity}
          isPrivate={isPrivate}
          saving={editSaving}
          error={saveError}
          privacySaving={privacySaving}
          onNameChange={setEditName}
          onCityChange={setEditCity}
          onTogglePrivacy={handleTogglePrivacy}
          onSave={handleSaveProfile}
          onClose={() => setShowEditProfile(false)}
        />
      )}

      {showEditGenres && (
        <EditGenresModal
          allGenres={ALL_GENRES}
          selected={editGenres}
          saving={genreSaving}
          error={saveError}
          onToggle={toggleGenre}
          onSave={handleSaveGenres}
          onClose={() => setShowEditGenres(false)}
        />
      )}
    </EditorialShell>
  )
}
