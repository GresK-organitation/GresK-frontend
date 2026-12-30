"use client"

import { useState } from "react"
import { Zap, AlertTriangle } from "lucide-react"
import { purchasedTicketHref } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"
import { buyTicket } from "@/lib/tickets/purchase"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import type { OfferPrice } from "./offer-price"

/** Precio y compra, con el aviso para quien no ha iniciado sesión. */
export function OfferPurchase({ event, price, expired, recommendationId }: {
  event: EventResponse
  price: OfferPrice
  expired: boolean
  recommendationId?: string
}) {
  const { hasDiscount, originalPrice, flashPrice } = price
  const savings = originalPrice - flashPrice
  const { isLoggedIn, role } = useAuth()
  const router = useRouter()
  const [buying, setBuying] = useState(false)
  const [buyError, setBuyError] = useState<string | null>(null)
  const [authWarn, setAuthWarn] = useState(false)

  async function handleBuy() {
    // No logueado → aviso
    if (!isLoggedIn || !role) {
      setAuthWarn(true)
      return
    }
    // Promotor / admin no puede comprar entradas
    if (role !== "user") {
      setBuyError("Solo los usuarios pueden comprar entradas.")
      return
    }
    setBuying(true)
    setBuyError(null)
    try {
      const ticket = await buyTicket(event.id, recommendationId)
      router.push(purchasedTicketHref(ticket))
    } catch (e) {
      setBuyError(e instanceof Error ? e.message : "Error al procesar la compra")
    } finally {
      setBuying(false)
    }
  }

  return (
    <>
      <div className="mt-4 flex flex-col gap-4 border border-black bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
            {hasDiscount ? "PRECIO REBAJADO" : "PRECIO"}
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-4xl font-black text-black">
              {flashPrice.toFixed(2)}€
            </span>
            {hasDiscount && (
              <span className="font-mono text-lg font-bold text-black/60 line-through">
                {originalPrice.toFixed(2)}€
              </span>
            )}
          </div>
          {hasDiscount && savings > 0 && (
            <p className="mt-0.5 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">
              Ahorras {savings.toFixed(2)}€
            </p>
          )}
        </div>
        <button
          onClick={handleBuy}
          disabled={buying || expired}
          className={`${EDITORIAL_BTN_INVERSE} shrink-0 px-8 py-4`}
        >
          {buying ? "[ PROCESANDO… ]" : expired ? "[ VENTA CERRADA ]" : "[ COMPRAR AHORA ]"}
          <Zap className="h-4 w-4" />
        </button>
      </div>

      {/* Aviso: no logueado */}
      {authWarn && (
        <div className="mt-3 flex items-start gap-3 border border-black bg-white p-4">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#c42e00]" />
          <div className="flex-1">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-black">
              Debes iniciar sesión o crear una cuenta para comprar tus entradas
            </p>
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => { setAuthWarn(false); router.push("/") }}
                className="border-2 border-black bg-black px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
              >
                [ INICIAR SESIÓN ]
              </button>
              <button
                onClick={() => setAuthWarn(false)}
                className="border-2 border-black bg-white px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
              >
                [ CANCELAR ]
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error de compra */}
      {buyError && (
        <p className="mt-2 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">
          {buyError}
        </p>
      )}
    </>
  )
}
