"use client"

import { useState } from "react"
import { Check, Clock } from "lucide-react"
import { followUser, unfollowUser } from "@/lib/api/social"
import { errorMessage, toast } from "@/lib/toast"

interface FollowUserButtonProps {
  userId: string
  initialIsFollowing: boolean
  initialHasPendingRequest: boolean
  size?: "sm" | "md"
  onChange?: (state: { isFollowing: boolean; hasPendingRequest: boolean }) => void
}

export function FollowUserButton({
  userId,
  initialIsFollowing,
  initialHasPendingRequest,
  size = "md",
  onChange,
}: FollowUserButtonProps) {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing)
  const [hasPendingRequest, setHasPendingRequest] = useState(initialHasPendingRequest)
  const [hovering, setHovering] = useState(false)
  const [loading, setLoading] = useState(false)

  const sizeClass = size === "sm" ? "px-3 py-1.5 text-[10px]" : "px-4 py-2 text-xs"

  async function handleClick() {
    if (loading) return
    setLoading(true)
    try {
      if (isFollowing || hasPendingRequest) {
        await unfollowUser(userId)
        setIsFollowing(false)
        setHasPendingRequest(false)
        onChange?.({ isFollowing: false, hasPendingRequest: false })
      } else {
        const status = await followUser(userId)
        const nowFollowing = status === "FOLLOWING" || status === "ALREADY_FOLLOWING"
        const nowPending = status === "REQUEST_PENDING" || status === "ALREADY_PENDING"
        setIsFollowing(nowFollowing)
        setHasPendingRequest(nowPending)
        onChange?.({ isFollowing: nowFollowing, hasPendingRequest: nowPending })
      }
    } catch (err) {
      toast.error(errorMessage(err, "No se pudo actualizar el seguimiento"))
    } finally {
      setLoading(false)
    }
  }

  if (isFollowing) {
    return (
      <button
        onClick={handleClick}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        disabled={loading}
        className={`flex items-center gap-1.5 border border-black font-mono font-bold uppercase tracking-widest transition-colors disabled:opacity-50 ${sizeClass} ${
          hovering ? "bg-[#FF3B00] text-black" : "bg-white text-black"
        }`}
      >
        {hovering ? "Dejar de seguir" : (
          <>
            <Check className="h-3.5 w-3.5" />
            Siguiendo
          </>
        )}
      </button>
    )
  }

  if (hasPendingRequest) {
    return (
      <button
        onClick={handleClick}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        disabled={loading}
        className={`flex items-center gap-1.5 border border-black bg-white font-mono font-bold uppercase tracking-widest text-black transition-colors disabled:opacity-50 ${sizeClass}`}
      >
        {hovering ? "Retirar solicitud" : (
          <>
            <Clock className="h-3.5 w-3.5" />
            Solicitado
          </>
        )}
      </button>
    )
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className={`border border-black bg-black font-mono font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50 ${sizeClass}`}
    >
      Seguir
    </button>
  )
}
