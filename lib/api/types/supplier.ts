export type SupplierCategory =
  | "SOUND"
  | "LIGHTING"
  | "BACKLINE_RENTAL"
  | "STAGING"
  | "CATERING"
  | "ACCOMMODATION"
  | "TRANSPORT"
  | "SECURITY"
  | "OTHER"

export type PricingUnit = "FLAT" | "PER_DAY" | "PER_UNIT" | "PER_PERSON"

export interface SupplierCatalogItem {
  id: string
  category: SupplierCategory
  itemName: string
  unitPriceAmount: number
  unitPriceCurrency: string
  pricingUnit: PricingUnit
  leadTimeDays: number | null
  active: boolean
  notes: string | null
}

export interface SupplierResponse {
  id: string
  promoterId: string
  name: string
  specialties: SupplierCategory[]
  contactName: string | null
  contactEmail: string | null
  contactPhone: string | null
  serviceCity: string | null
  active: boolean
  catalog: SupplierCatalogItem[]
  createdAt: string
}

export interface CreateSupplierPayload {
  name: string
  specialties: SupplierCategory[]
  contactName?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
  serviceCity?: string | null
}

export interface CreateCatalogItemPayload {
  category: SupplierCategory
  itemName: string
  unitPriceAmount: number
  unitPriceCurrency: string
  pricingUnit: PricingUnit
  leadTimeDays?: number | null
  notes?: string | null
}

/** Resumen de uso de un proveedor en las cotizaciones de la promotora. */
export interface SupplierUsageSummary {
  supplierId: string
  eventsCount: number
  /** Un importe por moneda. */
  totals: { amount: number; currency: string }[]
  lastUsedAt: string | null
  lastEventTitle: string | null
}

export interface SupplierUsageLine {
  eventId: string
  eventTitle: string
  eventDate: string | null
  description: string
  quantity: number
  unitCost: number | null
  currency: string | null
  subtotal: number | null
}
