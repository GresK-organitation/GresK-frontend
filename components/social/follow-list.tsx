"use client"

import { useEffect, useState } from "react"
import { getFollowers, getFollowing, type UserSummary } from "@/lib/api/social"
import { EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import { UserRow } from "@/components/social/user-row"

interface FollowListProps {
  userId: string
  type: "followers" | "following"
}

export function FollowList({ userId, type }: FollowListProps) {
  const [users, setUsers] = useState<UserSummary[] | null>(null)
  const [forbidden, setForbidden] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setForbidden(false)
    const fetcher = type === "followers" ? getFollowers : getFollowing
    fetcher(userId)
      .then((res) => {
        if (cancelled) return
        if (res.forbidden) {
          setForbidden(true)
          setUsers([])
        } else {
          setUsers(res.users)
        }
      })
      .catch(() => {
        if (!cancelled) setUsers([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId, type])

  if (loading) {
    return (
      <div className="space-y-2">
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-16" />
      </div>
    )
  }

  if (forbidden) {
    return <EmptyBlock title="Cuenta privada" description="Contenido no disponible." />
  }

  if (!users || users.length === 0) {
    return (
      <EmptyBlock
        title={type === "followers" ? "Sin seguidores" : "Sin seguidos"}
        description={type === "followers" ? "Todavía no tiene seguidores." : "Todavía no sigue a nadie."}
      />
    )
  }

  return (
    <div className="space-y-2">
      {users.map((u) => (
        <UserRow key={u.id} user={u} />
      ))}
    </div>
  )
}
