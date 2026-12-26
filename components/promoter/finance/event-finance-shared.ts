import type { CostSubcategory } from "@/lib/api/types/finance"
import { EDITORIAL_CARD } from "@/components/ui/editorial"

export const SUBCATEGORY_LABEL: Record<CostSubcategory, string> = {
  ARTIST_FEE: "Caché artista",
  VENUE_RENTAL: "Alquiler de recinto",
  PRODUCTION: "Producción",
  INSURANCE: "Seguro",
  VAT_TAX: "IVA / impuestos",
  SGAE_ROYALTIES: "Derechos SGAE",
  TICKETING_COMMISSION: "Comisión de venta de entradas",
  BAR_PERCENTAGE: "Porcentaje de barra",
  OTHER: "Otros",
}

export function formatDate(iso: string | null) {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
}

export function formatMoney(amount: number, currency = "EUR") {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount)
}

const BADGE = "px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest"
export const BADGE_NEUTRAL = `${BADGE} border border-black/40 bg-white text-black/60`
export const BADGE_OUTLINE = `${BADGE} border border-black bg-white text-black`
export const BADGE_SOLID = `${BADGE} border border-black bg-black text-white`
export const BADGE_ALERT = `${BADGE} border border-[#FF3B00] bg-white text-[#c42e00]`
export const ICON_BTN =
  "border-2 border-black p-1.5 transition-colors hover:bg-black hover:text-white disabled:opacity-40"
export const SMALL_BTN =
  "inline-flex items-center gap-1 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white disabled:opacity-40"
export const ROW_CARD = `flex flex-wrap items-center justify-between gap-3 p-4 ${EDITORIAL_CARD}`
export const LABEL = "font-mono text-[11px] font-bold uppercase tracking-widest text-black/65"
export const EMPTY_TEXT = "font-mono text-xs uppercase tracking-widest text-black/65"
