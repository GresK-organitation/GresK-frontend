"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { useParams, useSearchParams } from "next/navigation"
import { User } from "lucide-react"
import { EditorialShell, EditorialBackLink } from "@/components/ui/editorial"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { MusicDnaComparison } from "@/components/fan/profile/music-dna-comparison"
import { FollowUserButton } from "@/components/fan/social/follow-user-button"
import { FollowList } from "@/components/fan/social/follow-list"
import { getFollowStats } from "@/lib/api/social"
import type { FollowStats } from "@/lib/api/types/social"

const TAB_TRIGGER_CLASS =
  "rounded-none border border-black bg-white px-2 py-2 font-mono text-[11px] font-bold uppercase tracking-normal text-black sm:px-4 sm:text-xs sm:tracking-widest data-[state=active]:bg-black data-[state=active]:text-white"

export default function OtherUserProfilePage() {
  const { userId } = useParams<{ userId: string }>()
  const searchParams = useSearchParams()
  const name = searchParams.get("name") ?? "este usuario"
  const city = searchParams.get("city")
  const avatarUrl = searchParams.get("avatarUrl")

  const [stats, setStats] = useState<FollowStats | null>(null)
  const [activeTab, setActiveTab] = useState("dna")

  useEffect(() => {
    let cancelled = false
    getFollowStats(userId)
      .then((s) => {
        if (!cancelled) setStats(s)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [userId])

  return (
    <EditorialShell>
      <EditorialBackLink href="/perfil/social" label="SOCIAL" />

      <article className="mb-10 flex flex-wrap items-center gap-5 border border-black bg-white p-5">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden border-2 border-black bg-[#F4F1EA]">
          {avatarUrl ? (
            <Image src={avatarUrl} alt={name} fill sizes="80px" className="object-cover grayscale" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <User className="h-8 w-8 text-black/60" />
            </div>
          )}
        </div>

        <div className="min-w-36 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="min-w-0 break-words font-sans text-2xl! font-black uppercase leading-none tracking-tight text-black md:text-3xl!">
              {name}
            </h1>
            {stats?.targetFollowsViewer && (
              <span className="bg-[#FF3B00] px-2 py-1 font-mono text-[10px] font-black uppercase tracking-widest text-black">
                [ TE SIGUE ]
              </span>
            )}
          </div>
          {city && <p className="mt-1 font-mono text-xs uppercase tracking-widest text-black/60">{"// "}{city}</p>}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs uppercase tracking-widest">
            <button onClick={() => setActiveTab("followers")} className="text-black/60 hover:text-[#c42e00]">
              <span className="font-black text-black">{stats?.followersCount ?? "—"}</span> seguidores
            </button>
            <button onClick={() => setActiveTab("following")} className="text-black/60 hover:text-[#c42e00]">
              <span className="font-black text-black">{stats?.followingCount ?? "—"}</span> siguiendo
            </button>
          </div>
        </div>

        {stats && (
          <FollowUserButton
            userId={userId}
            initialIsFollowing={stats.viewerIsFollowing}
            initialHasPendingRequest={stats.viewerHasPendingRequest}
          />
        )}
      </article>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-8 h-auto w-full gap-px sm:w-fit rounded-none bg-transparent p-0">
            <TabsTrigger value="dna" className={TAB_TRIGGER_CLASS}>ADN musical</TabsTrigger>
            <TabsTrigger value="followers" className={TAB_TRIGGER_CLASS}>Seguidores</TabsTrigger>
            <TabsTrigger value="following" className={TAB_TRIGGER_CLASS}>Siguiendo</TabsTrigger>
          </TabsList>

          <TabsContent value="dna">
            <MusicDnaComparison otherUserId={userId} otherUserName={name} />
          </TabsContent>

          <TabsContent value="followers">
            <FollowList userId={userId} type="followers" />
          </TabsContent>

          <TabsContent value="following">
            <FollowList userId={userId} type="following" />
          </TabsContent>
        </Tabs>
    </EditorialShell>
  )
}
