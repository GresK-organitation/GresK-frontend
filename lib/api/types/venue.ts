// Contrato verificado contra el OpenAPI real del backend (GET /v3/api-docs).

export interface VenuePayload {
  name: string
  street: string
  city: string
  country: string
  latitude: number
  longitude: number
  externalPlaceId?: string   // id de Google Places — evita duplicados en el catálogo compartido
}

export interface AddressResponse {
  street: string
  city: string
  country: string
}

/** Lo que un fan puede saber de una sala. */
export interface VenueSummary {
  id: string
  name: string
  street: string
  city: string
}

/** Resultado del autocompletado — combina catálogo propio con sugerencias externas. */
export interface VenueSearchResult {
  existingVenueId: string | null
  externalPlaceId: string
  name: string
  street: string
  city: string
  country: string
  latitude: number
  longitude: number
  alreadyInCatalog: boolean
}

export interface VenueProfilePayload {
  contactName?: string
  contactPhone?: string
  contactEmail?: string
  internalNotes?: string
  tags?: string[]
}

export type VenueProfileResponse = VenueProfilePayload

export type CapacityLayout = "STANDING" | "SEATED" | "MIXED"

export interface CapacityConfigurationPayload {
  code: string    // identificador único dentro del recinto, p.ej. "PISTA"
  label: string   // nombre visible, p.ej. "Pista"
  layout: CapacityLayout
  maxCapacity: number
}

// El backend no asigna id propio — el código es el identificador dentro del recinto.
export type CapacityConfigurationResponse = CapacityConfigurationPayload

export interface CurfewPayload {
  hardCutoff: string          // LocalTime como "HH:mm" (o "HH:mm:ss")
  maxDecibels: number
  restrictedDays: string[]    // ["FRIDAY", "SATURDAY", …]
  notes?: string
}

export type CurfewResponse = CurfewPayload

export interface EvacuationPlanPayload {
  documentAssetId: string
  certifiedCapacity?: number
  lastReviewedAt: string      // fecha ISO "YYYY-MM-DD"
  reviewedBy?: string
}

export type EvacuationPlanResponse = EvacuationPlanPayload

export type LicenseType = "SPECTACLE_PUBLIC" | "NOISE_PERMIT" | "ALCOHOL_SERVICE" | "FIRE_SAFETY" | "OTHER"

export interface LicensePayload {
  licenseNumber: string
  type: LicenseType
  issuingAuthority: string
  validFrom: string    // fecha ISO
  validUntil: string   // fecha ISO
}

export interface LicenseResponse extends LicensePayload {
  currentlyValid: boolean
}

export interface LoadingDockPayload {
  accessHeightMeters?: number
  accessWidthMeters?: number
  maxVehicleWeightKg?: number
  windowStart: string   // LocalTime "HH:mm"
  windowEnd: string     // LocalTime "HH:mm"
  dockCount?: number
  notes?: string
}

export type LoadingDockResponse = LoadingDockPayload

/** PENDING_VERIFICATION = ficha aún no revisada por Gresk; VERIFIED = solo la edita el equipo de Gresk. */
export type VerificationStatus = "PENDING_VERIFICATION" | "VERIFIED"

export interface VenueResponse {
  id: string
  createdByPromoterId: string
  externalPlaceId: string | null
  name: string
  address: AddressResponse
  capacityConfigurations: CapacityConfigurationResponse[]
  curfewPolicy: CurfewResponse | null
  evacuationPlan: EvacuationPlanResponse | null
  licenses: LicenseResponse[]
  loadingDockSpec: LoadingDockResponse | null
  active: boolean
  verificationStatus: VerificationStatus
  verifiedAt: string | null
  createdAt: string
  updatedAt: string
}
