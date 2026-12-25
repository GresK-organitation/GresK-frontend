"use client"

import { useState } from "react"
import Image from "next/image"
import { Heart, Share2 } from "lucide-react"
import type { EventResponse } from "@/lib/api/types/event"
import type { OfferPrice } from "./offer-price"

export function OfferCover({ event, price }: { event: EventResponse; price: OfferPrice }) {
  const { hasDiscount, originalPrice, flashPrice, discountPct } = price
  const [liked, setLiked] = useState(false)

  return (
    <div className="relative aspect-square w-full overflow-hidden border border-black bg-black/5">
      {event.coverImageUrl ? (
        <Image
          src={event.coverImageUrl}
          alt={event.title}
          fill sizes="(max-width: 1024px) 100vw, 512px"
          className="object-cover grayscale"
          preload
        />
      ) : (
        <div className="flex h-full items-center justify-center bg-black/5">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-black/60">[ SIN IMAGEN ]</p>
        </div>
      )}

      {/* Discount badge */}
      {hasDiscount && (
        <div className="absolute left-0 top-0 flex flex-col items-center justify-center border-b border-r border-black bg-[#FF3B00] px-4 py-3">
          <span className="font-mono text-2xl font-black leading-none text-black">
            -{discountPct}%
          </span>
          <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-black">
            DESCUENTO
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="absolute bottom-0 right-0 flex items-center">
        <button
          onClick={() => setLiked(!liked)}
          aria-label="Guardar"
          className="flex h-10 w-10 items-center justify-center border-l border-t border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
        >
          <Heart className={`h-4 w-4 ${liked ? "fill-[#FF3B00] text-[#c42e00]" : ""}`} />
        </button>
        <button
          aria-label="Compartir"
          className="flex h-10 w-10 items-center justify-center border-l border-t border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
        >
          <Share2 className="h-4 w-4" />
        </button>
      </div>

      {/* Price badge */}
      <div className="absolute bottom-0 left-0 flex items-center gap-2 border-r border-t border-black bg-white px-3 py-2">
        {hasDiscount && (
          <span className="font-mono text-xs font-bold text-black/60 line-through">
            {originalPrice.toFixed(2)}€
          </span>
        )}
        <span className="font-mono text-sm font-black text-black">{flashPrice.toFixed(2)}€</span>
      </div>
    </div>
  )
}
