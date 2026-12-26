import { useCallback, useEffect, useRef, useState } from "react"
import { deleteArtist, getMyArtists, updateArtistStatus } from "@/lib/api/artist"
import { ApiError } from "@/lib/api/client"
import type { ArtistStatus, PromoterArtist } from "@/lib/api/types/artist"
import { useAuth } from "@/lib/auth-context"

const UNDO_MS = 6000

/** Los artistas de la promotora: cargarlos, cambiar su estado y borrarlos con unos segundos para deshacer. */
export function useArtists() {
  const { isLoggedIn } = useAuth()
  const [artists, setArtists] = useState<PromoterArtist[]>([])
  const [loadState, setLoadState] = useState<"loading" | "error" | "ready">("loading")
  const [loadError, setLoadError] = useState("")
  const [loadStatus, setLoadStatus] = useState<number | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  // Retirados de la lista a la espera de que venza el plazo de "Deshacer".
  const [pending, setPending] = useState<PromoterArtist[]>([])
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  const load = useCallback(() => {
    getMyArtists()
      .then((list) => {
        setArtists(list)
        setLoadState("ready")
      })
      .catch((e: unknown) => {
        setLoadError(e instanceof Error ? e.message : "No se pudieron cargar los artistas")
        setLoadStatus(e instanceof ApiError ? e.status : null)
        setLoadState("error")
      })
  }, [])

  useEffect(() => {
    if (!isLoggedIn) return
    load()
  }, [isLoggedIn, load])

  function retry() {
    setLoadState("loading")
    load()
  }

  // Al salir de la pantalla, los borrados pendientes se confirman en lugar de perderse.
  useEffect(() => {
    const pendingTimers = timers.current
    return () => {
      pendingTimers.forEach((timer, id) => {
        clearTimeout(timer)
        deleteArtist(id).catch(() => {/* sin UI donde avisar */})
      })
      pendingTimers.clear()
    }
  }, [])

  function changeStatus(artist: PromoterArtist, status: ArtistStatus) {
    if (artist.status === status) return
    setActionError(null)
    setArtists((prev) => prev.map((a) => (a.id === artist.id ? { ...a, status } : a)))
    updateArtistStatus(artist.id, status).catch((e: unknown) => {
      setArtists((prev) =>
        prev.map((a) => (a.id === artist.id ? { ...a, status: artist.status } : a)),
      )
      setActionError(
        `No se pudo cambiar el estado de ${artist.name}: ${e instanceof Error ? e.message : "error de red"}`,
      )
    })
  }

  function requestDelete(artist: PromoterArtist) {
    setActionError(null)
    setArtists((prev) => prev.filter((a) => a.id !== artist.id))
    setPending((prev) => [...prev, artist])

    timers.current.set(
      artist.id,
      setTimeout(() => commitDelete(artist), UNDO_MS),
    )
  }

  function commitDelete(artist: PromoterArtist) {
    timers.current.delete(artist.id)
    deleteArtist(artist.id)
      .then(() => setPending((prev) => prev.filter((a) => a.id !== artist.id)))
      .catch((e: unknown) => {
        setPending((prev) => prev.filter((a) => a.id !== artist.id))
        setArtists((prev) => [...prev, artist])
        setActionError(
          `No se pudo eliminar a ${artist.name}: ${e instanceof Error ? e.message : "error de red"}`,
        )
      })
  }

  function undoDelete(artist: PromoterArtist) {
    const timer = timers.current.get(artist.id)
    if (timer) clearTimeout(timer)
    timers.current.delete(artist.id)
    setPending((prev) => prev.filter((a) => a.id !== artist.id))
    setArtists((prev) => [...prev, artist])
  }

  return {
    artists, pending, loadState, loadError, loadStatus, retry, changeStatus, requestDelete, undoDelete,
    actionError, dismissError: () => setActionError(null),
  }
}
