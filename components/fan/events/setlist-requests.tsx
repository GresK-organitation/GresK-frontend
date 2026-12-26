"use client"

import { useEffect, useState } from "react"
import { confirmSetlist, getSetlist, proposeSong, upvoteSong } from "@/lib/api/setlist"
import type { SetlistResponse } from "@/lib/api/types/setlist"
import { ApiError } from "@/lib/api/client"
import { EDITORIAL_INPUT } from "@/components/ui/editorial"
import { SHEET_BTN, SHEET_BTN_INVERSE, SheetSection } from "./shared"

/** Canciones que pide la gente para un concierto. */
export function SetlistRequests({ eventId, headliner, canPropose, isPromoter, onNeedLogin }: {
  eventId: string
  /** Artista principal: rellena el campo para no tener que escribirlo. */
  headliner: string
  canPropose: boolean
  isPromoter: boolean
  onNeedLogin: () => void
}) {
  const [setlist, setSetlist] = useState<SetlistResponse | null>(null)
  const [open, setOpen] = useState(false)
  const [artist, setArtist] = useState(headliner)
  const [track, setTrack] = useState("")
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getSetlist(eventId)
      .then(setSetlist)
      // Sin lista todavía (404), o sin sesión para leerla, se invita a proponer la primera.
      .catch((e) => {
        if (e instanceof ApiError && [401, 403, 404].includes(e.status)) setSetlist({ eventId, status: "DRAFT", songs: [] })
      })
  }, [eventId, canPropose])

  if (!setlist) return null
  const confirmed = setlist.status === "CONFIRMED"

  async function run(key: string, work: () => Promise<SetlistResponse>, fallback: string) {
    setBusy(key)
    setError(null)
    try {
      setSetlist(await work())
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : fallback)
      return false
    } finally {
      setBusy(null)
    }
  }

  async function propose(e: React.FormEvent) {
    e.preventDefault()
    if (!artist.trim() || !track.trim()) return
    const ok = await run("propose", () => proposeSong(eventId, { artist: artist.trim(), track: track.trim() }), "No se pudo proponer la canción.")
    if (ok) {
      setTrack("")
      setOpen(false)
    }
  }

  return (
    <SheetSection title={confirmed ? "Va a sonar" : "Pide una canción"}>
      <p className="font-sans text-[15px]">
        {confirmed
          ? "El repertorio ya está confirmado."
          : setlist.songs.length > 0
            ? "Propón o vota lo que quieres que suene."
            : "Nadie ha pedido nada todavía. Propón la primera."}
      </p>

      {setlist.songs.length > 0 && (
        <ul className="flex flex-col gap-2">
          {[...setlist.songs].sort((a, b) => b.upvotes - a.upvotes).map((s) => (
            <li key={s.songId} className="flex items-center justify-between gap-3 border border-black bg-white py-2 pl-3 pr-2">
              <div className="min-w-0">
                <p className="truncate font-sans text-[15px] font-bold">{s.track}</p>
                <p className="truncate font-sans text-[13px] text-black/65">{s.artist}</p>
              </div>
              <button
                type="button"
                onClick={() => (canPropose ? run(s.songId, () => upvoteSong(eventId, s.songId), "No se pudo votar la canción.") : onNeedLogin())}
                disabled={s.upvotedByCurrentUser || confirmed || isPromoter || busy === s.songId}
                aria-pressed={s.upvotedByCurrentUser}
                aria-label={`Votar ${s.track}`}
                className={`min-h-11 min-w-15 shrink-0 border border-black font-mono text-[13px] font-bold ${
                  s.upvotedByCurrentUser ? "bg-black text-white" : "bg-white text-black hover:bg-black hover:text-white"
                }`}
              >
                ↑ {s.upvotes}
              </button>
            </li>
          ))}
        </ul>
      )}

      {!confirmed && !isPromoter && (open ? (
        <form onSubmit={propose} className="flex flex-col gap-3 border border-black bg-white p-4">
          <label className="font-sans text-sm font-bold">
            Canción
            <input autoFocus value={track} onChange={(e) => setTrack(e.target.value)} className={`${EDITORIAL_INPUT} mt-1 min-h-11 text-base!`} />
          </label>
          <label className="font-sans text-sm font-bold">
            Artista
            <input value={artist} onChange={(e) => setArtist(e.target.value)} className={`${EDITORIAL_INPUT} mt-1 min-h-11 text-base!`} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setOpen(false)} className={SHEET_BTN}>Cancelar</button>
            <button type="submit" disabled={busy === "propose" || !track.trim() || !artist.trim()} className={SHEET_BTN_INVERSE}>
              {busy === "propose" ? "Enviando…" : "Proponer"}
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => (canPropose ? setOpen(true) : onNeedLogin())} className={SHEET_BTN}>
          + Proponer canción
        </button>
      ))}

      {isPromoter && !confirmed && setlist.songs.length > 0 && (
        <button type="button" disabled={busy === "confirm"} onClick={() => run("confirm", () => confirmSetlist(eventId), "No se pudo confirmar el repertorio.")} className={SHEET_BTN}>
          {busy === "confirm" ? "Confirmando…" : "Confirmar repertorio"}
        </button>
      )}
      {error && <p role="alert" className="font-sans text-sm font-bold text-[#c42e00]">{error}</p>}
    </SheetSection>
  )
}
