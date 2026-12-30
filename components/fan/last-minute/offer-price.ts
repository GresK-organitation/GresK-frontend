import type { EventResponse } from "@/lib/api/types/event"

export interface OfferPrice {
  hasDiscount: boolean
  originalPrice: number
  flashPrice: number
  discountPct: number
}

export function offerPrice(event: EventResponse): OfferPrice {
  const hasDiscount = event.discountedAmount != null
  const originalPrice = event.amount ?? 0
  const flashPrice = event.discountedAmount ?? originalPrice
  const discountPct = hasDiscount ? Math.round(((originalPrice - flashPrice) / originalPrice) * 100) : 0
  return { hasDiscount, originalPrice, flashPrice, discountPct }
}
