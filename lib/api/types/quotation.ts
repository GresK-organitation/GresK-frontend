import type { FulfillmentSource, RiderItemCategory } from "./rider"

export type QuoteStatus = "DRAFT" | "CONFIRMED"

export interface EventQuoteLine {
  id: string
  riderType: "TECHNICAL" | "HOSPITALITY"
  riderId: string
  lineItemId: string
  category: RiderItemCategory
  description: string
  quantity: number
  fulfillmentSource: FulfillmentSource
  supplierId: string | null
  catalogItemId: string | null
  unitCostAmount: number | null
  unitCostCurrency: string | null
  subtotal: number
}

/** El más barato que hay para una línea sin proveedor. */
export interface SupplierSuggestion {
  lineId: string
  supplierId: string
  supplierName: string
  catalogItemId: string
  itemName: string
  unitCostAmount: number
  unitCostCurrency: string
}

export interface EventQuoteResponse {
  id: string
  eventId: string
  promoterId: string
  currency: string
  status: QuoteStatus
  lines: EventQuoteLine[]
  totalEstimatedCost: number
  createdAt: string
  updatedAt: string
}
