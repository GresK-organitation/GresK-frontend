"use client"

import { createContext, useCallback, useContext, useMemo, useState } from "react"

/** Lo que suena en el mini reproductor. */
export interface PlayerTrack {
  artistId: string
  name: string
  /** URL del reproductor incrustado de Spotify. */
  embed: string
}

interface PlayerContextType {
  current: PlayerTrack | null
  /** Pone a un artista; si ya es el que suena, lo cierra. */
  toggle: (track: PlayerTrack) => void
  close: () => void
}

const PlayerContext = createContext<PlayerContextType>({ current: null, toggle: () => {}, close: () => {} })

/** Vive en el layout raíz para que la música no se corte al cambiar de pantalla. */
export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<PlayerTrack | null>(null)
  const toggle = useCallback(
    (track: PlayerTrack) => setCurrent((cur) => (cur?.artistId === track.artistId ? null : track)),
    [],
  )
  const close = useCallback(() => setCurrent(null), [])
  const value = useMemo(() => ({ current, toggle, close }), [current, toggle, close])

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
}

export function usePlayer() {
  return useContext(PlayerContext)
}
