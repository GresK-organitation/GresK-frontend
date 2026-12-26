"use client"

import { useState } from "react"
import { Share2, Loader2, Check, Copy } from "lucide-react"
import { generateMusicDnaCard, recordMusicDnaCardShare } from "@/lib/api/musicdna"
import type { MusicDnaCardResponse } from "@/lib/api/types/musicdna"
import { ApiError } from "@/lib/api/client"

/** Botón "Compartir" del ADN musical: genera la carta y dispara el share nativo (o un fallback con copiar enlace). */
export function MusicDnaShareButton() {
  const [loading, setLoading] = useState(false)
  const [card, setCard] = useState<MusicDnaCardResponse | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleClick() {
    setLoading(true)
    setError(null)
    let generated: MusicDnaCardResponse
    try {
      generated = card ?? (await generateMusicDnaCard())
      setCard(generated)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se ha podido generar la carta")
      setLoading(false)
      return
    }
    setLoading(false)

    // A partir de aquí la carta ya existe — un fallo de share/clipboard (p. ej.
    // por haber perdido la activación del usuario tras el await anterior, algo
    // habitual en Safari) no debe leerse como un fallo de generación: el botón
    // "Copiar enlace de nuevo" de abajo sigue disponible como fallback.
    try {
      if (navigator.share) {
        await navigator.share({ title: "Mi ADN musical en GresK", url: generated.shareUrl })
        await recordMusicDnaCardShare(generated.shareToken, "native_share").catch(() => {})
      } else {
        await navigator.clipboard.writeText(generated.shareUrl)
        setCopied(true)
        await recordMusicDnaCardShare(generated.shareToken, "generic").catch(() => {})
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {
      // Cancelado por el usuario, o el navegador bloqueó el share/copy automático — se ignora.
    }
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={loading}
        className="flex items-center gap-2 border-2 border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-40"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : copied ? (
          <Check className="h-4 w-4" />
        ) : (
          <Share2 className="h-4 w-4" />
        )}
        {copied ? "Enlace copiado" : "Compartir mi ADN"}
      </button>
      {error && <p className="mt-2 font-mono text-xs font-bold uppercase text-[#c42e00]">{error}</p>}
      {card && !navigator.share && !copied && (
        <button
          onClick={() => navigator.clipboard.writeText(card.shareUrl).then(() => setCopied(true)).catch(() => {})}
          className="mt-2 flex items-center gap-1 font-mono text-xs text-black/60 hover:text-black"
        >
          <Copy className="h-3 w-3" /> Copiar enlace de nuevo
        </button>
      )}
    </div>
  )
}
