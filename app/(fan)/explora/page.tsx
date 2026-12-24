"use client"

import { useEffect, useState } from "react"
import { ExploraView } from "@/components/fan/explora/explora-view"
import { useAuth } from "@/lib/auth-context"
import { getUserDashboard } from "@/lib/api/user"

export default function ExploraPage() {
  const { isLoggedIn } = useAuth()
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>([])

  useEffect(() => {
    if (!isLoggedIn) return
    getUserDashboard()
      .then((dash) => setFavoriteGenres(dash.musicGenres))
      .catch(() => {})
  }, [isLoggedIn])

  return <ExploraView favoriteGenres={favoriteGenres} />
}
