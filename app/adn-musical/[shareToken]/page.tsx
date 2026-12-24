"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Share2, Sparkles } from "lucide-react"
import { getPublicMusicDnaCard, recordMusicDnaCardShare } from "@/lib/api/musicdna"
import type { PublicMusicDnaCardResponse } from "@/lib/api/types/musicdna"
import { Navbar } from "@/components/dashboard/navbar"

export default function PublicMusicDnaCardPage() {
  const { shareToken } = useParams<{ shareToken: string }>()

  const [card, setCard] = useState<PublicMusicDnaCardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    let cancelled = false
    getPublicMusicDnaCard(shareToken)
      .then((res) => {
        if (cancelled) return
        if (res === null) setNotFound(true)
        else setCard(res)
      })
      .catch(() => {
        if (!cancelled) setNotFound(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [shareToken])

  async function handleShare() {
    if (!card) return
    const shareUrl = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({ title: "ADN musical · GresK", text: card.summaryPhrase, url: shareUrl })
        await recordMusicDnaCardShare(shareToken, "native_share").catch(() => {})
      } catch {
        // Cancelado por el usuario.
      }
    } else {
      await navigator.clipboard.writeText(shareUrl)
      await recordMusicDnaCardShare(shareToken, "generic").catch(() => {})
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="mx-auto flex max-w-lg flex-col items-center px-4 pb-16 pt-28 text-center md:px-8">
        {loading && (
          <div className="h-96 w-full max-w-xs animate-pulse rounded-3xl bg-gray-100" />
        )}

        {!loading && notFound && (
          <div className="flex flex-col items-center rounded-3xl border border-gray-200 bg-gray-50 px-6 py-16">
            <Sparkles className="h-8 w-8 text-gray-400" />
            <h1 className="mt-4 text-xl font-black text-black">Esta carta ya no existe</h1>
            <p className="mt-2 max-w-sm text-sm font-medium text-gray-500">
              El enlace no es válido o ha caducado. Descubre tu propio ADN musical en GresK.
            </p>
          </div>
        )}

        {!loading && card && (
          <>
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">ADN musical</p>
            <div className="relative mt-4 aspect-[3/4] w-full max-w-xs overflow-hidden rounded-3xl border border-gray-200 bg-gray-50">
              <Image src={card.imageUrl} alt="Carta de ADN musical" fill sizes="320px" className="object-cover" />
            </div>
            <p className="mt-6 text-2xl font-black text-black">{card.summaryPhrase}</p>

            <button
              onClick={handleShare}
              className="mt-6 flex items-center gap-1.5 rounded-full bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
            >
              <Share2 className="h-4 w-4" /> Compartir
            </button>
          </>
        )}

        <Link
          href="/"
          className="mt-8 rounded-full border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-black hover:border-black"
        >
          Descubre tu propio ADN musical
        </Link>
      </main>
    </div>
  )
}
