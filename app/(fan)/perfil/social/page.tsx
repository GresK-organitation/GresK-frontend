"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { EditorialShell, EditorialBackLink, EditorialPageTitle, SkeletonBlock, editorialTabClass } from "@/components/ui/editorial"
import { FollowList } from "@/components/fan/social/follow-list"
import { FollowRequestsList } from "@/components/fan/social/follow-requests-list"
import { getUserDashboard } from "@/lib/api/user"
import type { UserDashboardResponse } from "@/lib/api/types/user"
import { getFollowRequests, getPrivacy } from "@/lib/api/social"

type SocialSubTab = "followers" | "following" | "requests"

// ── Page wrapper (Suspense requerido para useSearchParams en App Router) ──────

export default function PerfilSocialPageWrapper() {
  return (
    <Suspense
      fallback={
        <EditorialShell>
          <SkeletonBlock className="h-24" />
        </EditorialShell>
      }
    >
      <PerfilSocialPage />
    </Suspense>
  )
}

function PerfilSocialPage() {
  const searchParams = useSearchParams()
  const initialTab = (searchParams.get("tab") as SocialSubTab | null) ?? "followers"

  const [dashboard, setDashboard] = useState<UserDashboardResponse | null>(null)
  const [isPrivate, setIsPrivate] = useState(false)
  const [pendingRequests, setPendingRequests] = useState(0)
  const [subTab, setSubTab] = useState<SocialSubTab>(initialTab)

  useEffect(() => {
    let cancelled = false
    getUserDashboard()
      .then((dash) => {
        if (!cancelled) setDashboard(dash)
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
  }, [])

  return (
    <EditorialShell>
      <EditorialBackLink href="/perfil" label="PERFIL" />
      <EditorialPageTitle eyebrow={dashboard?.name} title="SOCIAL" />

      <div className="mb-6 flex w-fit flex-wrap gap-px">
        <button onClick={() => setSubTab("followers")} className={editorialTabClass(subTab === "followers")}>
          Seguidores
        </button>
        <button onClick={() => setSubTab("following")} className={editorialTabClass(subTab === "following")}>
          Siguiendo
        </button>
        {isPrivate && (
          <button onClick={() => setSubTab("requests")} className={editorialTabClass(subTab === "requests")}>
            Solicitudes
            {pendingRequests > 0 && <span className="ml-2 text-[#c42e00]">[ {pendingRequests} ]</span>}
          </button>
        )}
      </div>

      {dashboard && subTab === "followers" && <FollowList userId={dashboard.userId} type="followers" />}
      {dashboard && subTab === "following" && <FollowList userId={dashboard.userId} type="following" />}
      {subTab === "requests" && <FollowRequestsList />}
    </EditorialShell>
  )
}
