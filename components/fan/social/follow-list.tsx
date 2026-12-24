"use client"

import { getFollowers, getFollowing } from "@/lib/api/social"
import { useLoad } from "@/hooks/use-load"
import { EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import { UserRow } from "@/components/fan/social/user-row"

interface FollowListProps {
  userId: string
  type: "followers" | "following"
}

export function FollowList({ userId, type }: FollowListProps) {
  const { data, loading } = useLoad(`${type}:${userId}`, () => (type === "followers" ? getFollowers : getFollowing)(userId))

  if (loading) {
    return (
      <div className="space-y-2">
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-16" />
      </div>
    )
  }

  if (data?.forbidden) {
    return <EmptyBlock title="Cuenta privada" description="Contenido no disponible." />
  }

  if (!data || data.users.length === 0) {
    return (
      <EmptyBlock
        title={type === "followers" ? "Sin seguidores" : "Sin seguidos"}
        description={type === "followers" ? "Todavía no tiene seguidores." : "Todavía no sigue a nadie."}
      />
    )
  }

  return (
    <div className="space-y-2">
      {data.users.map((u) => (
        <UserRow key={u.id} user={u} />
      ))}
    </div>
  )
}
