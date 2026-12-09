"use client"

import { useState } from "react"
import { Heart } from "lucide-react"
import { followTastemaker, unfollowTastemaker } from "@/lib/api/tastemakers"

interface Props {
  tastemakerId: string
  initiallyFollowing: boolean
  disabled?: boolean
}

export function FollowTastemakerButton({ tastemakerId, initiallyFollowing, disabled }: Props) {
  const [following, setFollowing] = useState(initiallyFollowing)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function toggle() {
    if (loading || disabled) return
    setLoading(true)
    setError(null)
    const next = !following
    setFollowing(next)
    try {
      if (next) await followTastemaker(tastemakerId)
      else await unfollowTastemaker(tastemakerId)
    } catch {
      setFollowing(!next)
      setError("No se ha podido actualizar. Inténtalo de nuevo.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <button
        onClick={toggle}
        disabled={loading || disabled}
        className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-widest transition-all disabled:opacity-60 ${
          following ? "border border-gray-300 bg-white text-black hover:border-black" : "bg-black text-white hover:bg-gray-800"
        }`}
      >
        <Heart className={`h-3.5 w-3.5 ${following ? "fill-black" : ""}`} />
        {following ? "Siguiendo" : "Seguir"}
      </button>
      {error && <p className="mt-1 text-[10px] font-semibold text-red-600">{error}</p>}
    </div>
  )
}
