"use client"

import { useState } from "react"
import { drawPoster, loadAvatar, posterToBlob, resolveFonts, type PosterMeta } from "@/lib/profile/poster-canvas"
import type { Poster } from "@/lib/profile/poster"

/**
 * Exporta el cartel como PNG 1080×1350: share nativo con archivo si el navegador lo permite;
 * si no, descarga. La imagen no incluye salas ni ciudades.
 */
export function SharePosterButton({
  poster,
  profile,
  avatarUrl,
}: {
  poster: Poster
  profile: Omit<PosterMeta, "avatar">
  avatarUrl?: string | null
}) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  if (poster.empty) return null

  async function handleShare() {
    setBusy(true)
    setMessage(null)
    try {
      await document.fonts.ready
      const canvas = document.createElement("canvas")
      const avatar = await loadAvatar(avatarUrl)
      drawPoster(canvas, poster, { ...profile, avatar }, resolveFonts())
      const blob = await posterToBlob(canvas)
      const file = new File([blob], `cartel-gresk-${profile.year}.png`, { type: "image/png" })

      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "Mi cartel en GresK" })
          return
        } catch (e) {
          if (e instanceof DOMException && e.name === "AbortError") return // el usuario canceló
          // otro fallo del share nativo → cae a la descarga
        }
      }
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = file.name
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 5000)
      setMessage("Imagen descargada")
    } catch {
      setMessage("No se ha podido generar la imagen")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="border-2 border-t-0 border-black bg-white">
      <button
        onClick={handleShare}
        disabled={busy}
        className="flex w-full items-center justify-between border-b border-black bg-[#FF3B00] px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white disabled:opacity-60"
      >
        <span>{busy ? "Generando…" : "[ Compartir cartel ]"}</span>
        <span>PNG -&gt;</span>
      </button>
      {message && (
        <p role="status" className="border-t border-black px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          {message}
        </p>
      )}
    </div>
  )
}
