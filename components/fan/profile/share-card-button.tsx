"use client"

import { Share2 } from "lucide-react"
import { recordMusicDnaCardShare } from "@/lib/api/musicdna"

export function ShareCardButton({ shareToken, text }: { shareToken: string; text: string }) {
  async function handleShare() {
    const url = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({ title: "ADN musical · GresK", text, url })
        await recordMusicDnaCardShare(shareToken, "native_share").catch(() => {})
      } catch {
        // Cancelado por el usuario.
      }
    } else {
      await navigator.clipboard.writeText(url)
      await recordMusicDnaCardShare(shareToken, "generic").catch(() => {})
    }
  }

  return (
    <button
      onClick={handleShare}
      className="mt-6 flex items-center gap-1.5 rounded-full bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
    >
      <Share2 className="h-4 w-4" /> Compartir
    </button>
  )
}
