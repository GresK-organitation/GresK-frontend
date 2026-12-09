// In-memory store for mock API routes.
// Uses global to survive Next.js HMR reloads in dev mode.

import { randomUUID } from "crypto"

export interface MockArtist {
  id: string
  promoterId: string
  name: string
  origin: string
  genres: string[]
  imageUrl: string | null
  bio: string | null
  status: string
  fee: string | null
  followers: string | null
  tags: string[]
  contact: string
  instagramUrl: string | null
  spotifyUrl: string | null
  eventsPlayed: number
  avgRating: number
  createdAt: string
  // ── Discovery ──────────────────────────────────────────────────────────────
  sizeTier: string          // NO_SPOTIFY | MICRO | SMALL | EMERGING | GROWING | ESTABLISHED
  spotifyPopularity: number | null
  greskScore: number
  greskDemandCount: number
  greskVerifiedAttendees: number
}

export interface MockEventArtist {
  id: string
  name: string
  imageUrl: string | null
}

export interface MockEvent {
  id: string
  title: string
  promoterId: string
  status: string
  genres: string[]
  description: string | null
  amount: number
  discountedAmount: number | null
  currency: string
  totalCapacity: number
  availableCapacity: number
  eventDate: string
  revealAt: string | null
  createdAt: string
  venueId: string | null
  street: string | null
  city: string | null
  country: string | null
  venue: string | null
  latitude: number | null
  longitude: number | null
  coverImageUrl: string | null
  artists: MockEventArtist[]
  flashDealEnabled: boolean | null
  flashDealHoursThreshold: number | null
  flashDealDiscountPercent: number | null
  flashDealApplied: boolean | null
}

/** Compat: primer género/artista — usado por agregaciones (discovery, tendencias) que aún son 1:1. */
export function primaryGenre(e: MockEvent): string | null { return e.genres[0] ?? null }
export function primaryArtistId(e: MockEvent): string | null { return e.artists[0]?.id ?? null }
export function primaryArtistName(e: MockEvent): string | null { return e.artists[0]?.name ?? null }

const SEED_ARTISTS: MockArtist[] = [
  {
    id: "artist-seed-1",
    promoterId: "mock-promoter-id",
    name: "Sevdaliza",
    origin: "Ámsterdam, NL",
    genres: ["ELECTRONIC", "POP"],
    imageUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80",
    bio: "Artista iraní-holandesa conocida por su música electrónica visceral y sus actuaciones únicas.",
    status: "AVAILABLE",
    fee: "8000",
    followers: "450000",
    tags: ["directo potente", "gran formato", "bilingüe"],
    contact: "booking@sevdaliza.com",
    instagramUrl: "https://instagram.com/sevdaliza",
    spotifyUrl: "https://open.spotify.com/artist/sevdaliza",
    eventsPlayed: 3,
    avgRating: 4.8,
    createdAt: new Date(Date.now() - 30 * 24 * 3600000).toISOString(),
    sizeTier: "ESTABLISHED",
    spotifyPopularity: 68,
    greskScore: 8.5,
    greskDemandCount: 41,
    greskVerifiedAttendees: 12,
  },
  {
    id: "artist-seed-2",
    promoterId: "mock-promoter-id",
    name: "C. Tangana",
    origin: "Madrid, ES",
    genres: ["TRAP", "FLAMENCO", "POP"],
    imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80",
    bio: "Artista madrileño que fusiona el trap con el flamenco y el pop urbano.",
    status: "CONFIRMED",
    fee: "15000",
    followers: "1200000",
    tags: ["banda propia", "gran formato", "festival"],
    contact: "management@ctangana.com",
    instagramUrl: "https://instagram.com/c.tangana",
    spotifyUrl: "https://open.spotify.com/artist/ctangana",
    eventsPlayed: 7,
    avgRating: 4.9,
    createdAt: new Date(Date.now() - 60 * 24 * 3600000).toISOString(),
    sizeTier: "ESTABLISHED",
    spotifyPopularity: 71,
    greskScore: 8.8,
    greskDemandCount: 58,
    greskVerifiedAttendees: 19,
  },
  {
    id: "artist-seed-3",
    promoterId: "mock-promoter-id",
    name: "Rusowsky",
    origin: "Barcelona, ES",
    genres: ["INDIE", "ELECTRONIC"],
    imageUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&q=80",
    bio: "Voz emergente del indie electrónico en español, referente de la nueva escena catalana.",
    status: "AVAILABLE",
    fee: "1500",
    followers: "38000",
    tags: ["intimista", "sala pequeña"],
    contact: "booking@rusowsky.com",
    instagramUrl: "https://instagram.com/rusowsky",
    spotifyUrl: "https://open.spotify.com/artist/rusowsky",
    eventsPlayed: 1,
    avgRating: 4.6,
    createdAt: new Date(Date.now() - 10 * 24 * 3600000).toISOString(),
    sizeTier: "MICRO",
    spotifyPopularity: 15,
    greskScore: 6.2,
    greskDemandCount: 9,
    greskVerifiedAttendees: 2,
  },
  {
    id: "artist-seed-4",
    promoterId: "mock-promoter-id",
    name: "Bad Gyal",
    origin: "Barcelona, ES",
    genres: ["REGGAETON", "POP"],
    imageUrl: "https://images.unsplash.com/photo-1571266028243-e4733b0f0bb0?w=400&q=80",
    bio: "Referente del reggaeton alternativo catalán con proyección internacional.",
    status: "NEGOTIATING",
    fee: "6000",
    followers: "310000",
    tags: ["gran formato", "urbano"],
    contact: "booking@badgyal.com",
    instagramUrl: "https://instagram.com/badgyal",
    spotifyUrl: "https://open.spotify.com/artist/badgyal",
    eventsPlayed: 4,
    avgRating: 4.5,
    createdAt: new Date(Date.now() - 200 * 24 * 3600000).toISOString(),
    sizeTier: "GROWING",
    spotifyPopularity: 55,
    greskScore: 8.1,
    greskDemandCount: 27,
    greskVerifiedAttendees: 8,
  },
  {
    id: "artist-seed-5",
    promoterId: "mock-promoter-id",
    name: "Kase.O",
    origin: "Sevilla, ES",
    genres: ["HIP_HOP"],
    imageUrl: "https://images.unsplash.com/photo-1500462918059-b1a0cb512f1d?w=400&q=80",
    bio: "Uno de los MCs más influyentes del hip hop en español, exlíder de Violadores del Verso.",
    status: "CONFIRMED",
    fee: "20000",
    followers: "900000",
    tags: ["leyenda", "gran formato"],
    contact: "management@kaseo.com",
    instagramUrl: "https://instagram.com/kaseo",
    spotifyUrl: "https://open.spotify.com/artist/kaseo",
    eventsPlayed: 12,
    avgRating: 4.9,
    createdAt: new Date(Date.now() - 400 * 24 * 3600000).toISOString(),
    sizeTier: "ESTABLISHED",
    spotifyPopularity: 62,
    greskScore: 9.0,
    greskDemandCount: 63,
    greskVerifiedAttendees: 22,
  },
  {
    id: "artist-seed-6",
    promoterId: "mock-promoter-id",
    name: "Judeline",
    origin: "Huelva, ES",
    genres: ["FLAMENCO", "ELECTRONIC"],
    imageUrl: "https://images.unsplash.com/photo-1487180144351-b8472da7d491?w=400&q=80",
    bio: "Fusiona flamenco, R&B y electrónica en un directo hipnótico.",
    status: "AVAILABLE",
    fee: "3500",
    followers: "72000",
    tags: ["fusión", "sala mediana"],
    contact: "booking@judeline.com",
    instagramUrl: "https://instagram.com/judeline",
    spotifyUrl: "https://open.spotify.com/artist/judeline",
    eventsPlayed: 2,
    avgRating: 4.7,
    createdAt: new Date(Date.now() - 60 * 24 * 3600000).toISOString(),
    sizeTier: "SMALL",
    spotifyPopularity: 28,
    greskScore: 7.0,
    greskDemandCount: 14,
    greskVerifiedAttendees: 4,
  },
  {
    id: "artist-seed-7",
    promoterId: "mock-promoter-id",
    name: "Alcalá Norte",
    origin: "Madrid, ES",
    genres: ["HIP_HOP", "JAZZ"],
    imageUrl: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=400&q=80",
    bio: "Colectivo madrileño que mezcla rap, jazz y crítica social en directo.",
    status: "AVAILABLE",
    fee: "2500",
    followers: "54000",
    tags: ["colectivo", "sala mediana"],
    contact: "booking@alcalanorte.com",
    instagramUrl: "https://instagram.com/alcalanorte",
    spotifyUrl: "https://open.spotify.com/artist/alcalanorte",
    eventsPlayed: 3,
    avgRating: 4.4,
    createdAt: new Date(Date.now() - 90 * 24 * 3600000).toISOString(),
    sizeTier: "EMERGING",
    spotifyPopularity: 38,
    greskScore: 6.8,
    greskDemandCount: 11,
    greskVerifiedAttendees: 3,
  },
  {
    id: "artist-seed-8",
    promoterId: "mock-promoter-id",
    name: "Sala Oscura",
    origin: "Bilbao, ES",
    genres: ["PUNK", "METAL"],
    imageUrl: "https://images.unsplash.com/photo-1461784180009-27c1303a64b6?w=400&q=80",
    bio: "Banda de punk-metal recién llegada a GresK, sin perfil de Spotify calculado todavía.",
    status: "AVAILABLE",
    fee: "800",
    followers: null,
    tags: ["directo crudo", "sala pequeña"],
    contact: "booking@salaoscura.com",
    instagramUrl: "https://instagram.com/salaoscura",
    spotifyUrl: null,
    eventsPlayed: 0,
    avgRating: 0,
    createdAt: new Date(Date.now() - 15 * 24 * 3600000).toISOString(),
    sizeTier: "NO_SPOTIFY",
    spotifyPopularity: null,
    greskScore: 0,
    greskDemandCount: 2,
    greskVerifiedAttendees: 0,
  },
]

const SEED_EVENTS: MockEvent[] = [
  {
    id: "event-seed-1",
    title: "Sevdaliza — Sala Razzmatazz",
    promoterId: "mock-promoter-id",
    status: "PUBLISHED",
    genres: ["ELECTRONIC"],
    description: "Una noche de electrónica visceral en el corazón de Barcelona.",
    amount: 28,
    discountedAmount: null,
    currency: "EUR",
    totalCapacity: 500,
    availableCapacity: 120,
    eventDate: new Date(Date.now() + 20 * 24 * 3600000).toISOString(),
    revealAt: null,
    createdAt: new Date(Date.now() - 10 * 24 * 3600000).toISOString(),
    venueId: null,
    street: "Carrer dels Almogàvers, 122",
    city: "Barcelona",
    country: "España",
    venue: "Razzmatazz",
    latitude: 41.4027,
    longitude: 2.1906,
    coverImageUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=80",
    artists: [{ id: "artist-seed-1", name: "Sevdaliza", imageUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80" }],
    flashDealEnabled: false,
    flashDealHoursThreshold: null,
    flashDealDiscountPercent: null,
    flashDealApplied: false,
  },
  {
    id: "event-seed-2",
    title: "C. Tangana — Wizink Center",
    promoterId: "mock-promoter-id",
    status: "PUBLISHED",
    genres: ["TRAP"],
    description: "El Madrileño vuelve a Madrid con su tour más ambicioso.",
    amount: 55,
    discountedAmount: 38.5,
    currency: "EUR",
    totalCapacity: 18000,
    availableCapacity: 4500,
    eventDate: new Date(Date.now() + 3 * 24 * 3600000).toISOString(),
    revealAt: null,
    createdAt: new Date(Date.now() - 45 * 24 * 3600000).toISOString(),
    venueId: null,
    street: "Av. Felipe II, s/n",
    city: "Madrid",
    country: "España",
    venue: "Wizink Center",
    latitude: 40.4327,
    longitude: -3.6616,
    coverImageUrl: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&q=80",
    artists: [{ id: "artist-seed-2", name: "C. Tangana", imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80" }],
    flashDealEnabled: true,
    flashDealHoursThreshold: 72,
    flashDealDiscountPercent: 30,
    flashDealApplied: true,
  },
  {
    id: "event-seed-3",
    title: "Rusowsky — Sala Apolo",
    promoterId: "mock-promoter-id",
    status: "PUBLISHED",
    genres: ["INDIE"],
    description: "Presentación íntima de su último EP.",
    amount: 18,
    discountedAmount: null,
    currency: "EUR",
    totalCapacity: 400,
    availableCapacity: 210,
    eventDate: new Date(Date.now() + 15 * 24 * 3600000).toISOString(),
    revealAt: null,
    createdAt: new Date(Date.now() - 8 * 24 * 3600000).toISOString(),
    venueId: null,
    street: "Carrer Nou de la Rambla, 113",
    city: "Barcelona",
    country: "España",
    venue: "Sala Apolo",
    latitude: 41.3757,
    longitude: 2.1686,
    coverImageUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80",
    artists: [{ id: "artist-seed-3", name: "Rusowsky", imageUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&q=80" }],
    flashDealEnabled: false,
    flashDealHoursThreshold: null,
    flashDealDiscountPercent: null,
    flashDealApplied: false,
  },
  {
    id: "event-seed-4",
    title: "Bad Gyal — Razzmatazz",
    promoterId: "mock-promoter-id",
    status: "PUBLISHED",
    genres: ["REGGAETON"],
    description: "Noche urbana con la reina del reggaeton catalán.",
    amount: 24,
    discountedAmount: null,
    currency: "EUR",
    totalCapacity: 900,
    availableCapacity: 340,
    eventDate: new Date(Date.now() + 5 * 24 * 3600000).toISOString(),
    revealAt: null,
    createdAt: new Date(Date.now() - 40 * 24 * 3600000).toISOString(),
    venueId: null,
    street: "Carrer dels Almogàvers, 122",
    city: "Barcelona",
    country: "España",
    venue: "Razzmatazz",
    latitude: 41.4027,
    longitude: 2.1906,
    coverImageUrl: "https://images.unsplash.com/photo-1571266028243-e4733b0f0bb0?w=800&q=80",
    artists: [{ id: "artist-seed-4", name: "Bad Gyal", imageUrl: "https://images.unsplash.com/photo-1571266028243-e4733b0f0bb0?w=400&q=80" }],
    flashDealEnabled: false,
    flashDealHoursThreshold: null,
    flashDealDiscountPercent: null,
    flashDealApplied: false,
  },
  {
    id: "event-seed-5",
    title: "Kase.O — Fibes",
    promoterId: "mock-promoter-id",
    status: "PUBLISHED",
    genres: ["HIP_HOP"],
    description: "El referente del hip hop español agota entradas en su tierra.",
    amount: 40,
    discountedAmount: null,
    currency: "EUR",
    totalCapacity: 5000,
    availableCapacity: 0,
    eventDate: new Date(Date.now() - 10 * 24 * 3600000).toISOString(),
    revealAt: null,
    createdAt: new Date(Date.now() - 120 * 24 * 3600000).toISOString(),
    venueId: null,
    street: "Av. Alcalde Luis Uruñuela, s/n",
    city: "Sevilla",
    country: "España",
    venue: "Fibes",
    latitude: 37.3968,
    longitude: -5.9539,
    coverImageUrl: "https://images.unsplash.com/photo-1500462918059-b1a0cb512f1d?w=800&q=80",
    artists: [{ id: "artist-seed-5", name: "Kase.O", imageUrl: "https://images.unsplash.com/photo-1500462918059-b1a0cb512f1d?w=400&q=80" }],
    flashDealEnabled: false,
    flashDealHoursThreshold: null,
    flashDealDiscountPercent: null,
    flashDealApplied: false,
  },
  {
    id: "event-seed-6",
    title: "Judeline — Sala El Puerto",
    promoterId: "mock-promoter-id",
    status: "PUBLISHED",
    genres: ["FLAMENCO"],
    description: "Fusión flamenco-electrónica en un directo hipnótico.",
    amount: 15,
    discountedAmount: null,
    currency: "EUR",
    totalCapacity: 600,
    availableCapacity: 480,
    eventDate: new Date(Date.now() + 40 * 24 * 3600000).toISOString(),
    revealAt: null,
    createdAt: new Date(Date.now() - 20 * 24 * 3600000).toISOString(),
    venueId: null,
    street: "Av. Ciudad de Huelva, s/n",
    city: "Huelva",
    country: "España",
    venue: "Sala El Puerto",
    latitude: 37.2614,
    longitude: -6.9447,
    coverImageUrl: "https://images.unsplash.com/photo-1487180144351-b8472da7d491?w=800&q=80",
    artists: [{ id: "artist-seed-6", name: "Judeline", imageUrl: "https://images.unsplash.com/photo-1487180144351-b8472da7d491?w=400&q=80" }],
    flashDealEnabled: false,
    flashDealHoursThreshold: null,
    flashDealDiscountPercent: null,
    flashDealApplied: false,
  },
  {
    id: "event-seed-7",
    title: "Alcalá Norte — Sala Copérnico",
    promoterId: "mock-promoter-id",
    status: "PUBLISHED",
    genres: ["HIP_HOP"],
    description: "Rap con jazz en directo y crítica social.",
    amount: 12,
    discountedAmount: null,
    currency: "EUR",
    totalCapacity: 350,
    availableCapacity: 200,
    eventDate: new Date(Date.now() + 25 * 24 * 3600000).toISOString(),
    revealAt: null,
    createdAt: new Date(Date.now() - 30 * 24 * 3600000).toISOString(),
    venueId: null,
    street: "Calle de Fuencarral, 64",
    city: "Madrid",
    country: "España",
    venue: "Sala Copérnico",
    latitude: 40.4258,
    longitude: -3.7023,
    coverImageUrl: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&q=80",
    artists: [{ id: "artist-seed-7", name: "Alcalá Norte", imageUrl: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=400&q=80" }],
    flashDealEnabled: false,
    flashDealHoursThreshold: null,
    flashDealDiscountPercent: null,
    flashDealApplied: false,
  },
  {
    id: "event-seed-8",
    title: "Sala Oscura — Kafe Antzokia",
    promoterId: "mock-promoter-id",
    status: "PUBLISHED",
    genres: ["PUNK"],
    description: "Directo crudo de punk-metal en Bilbao.",
    amount: 10,
    discountedAmount: null,
    currency: "EUR",
    totalCapacity: 250,
    availableCapacity: 180,
    eventDate: new Date(Date.now() + 8 * 24 * 3600000).toISOString(),
    revealAt: null,
    createdAt: new Date(Date.now() - 12 * 24 * 3600000).toISOString(),
    venueId: null,
    street: "San Bizente Kalea, 4",
    city: "Bilbao",
    country: "España",
    venue: "Kafe Antzokia",
    latitude: 43.2591,
    longitude: -2.9250,
    coverImageUrl: "https://images.unsplash.com/photo-1461784180009-27c1303a64b6?w=800&q=80",
    artists: [{ id: "artist-seed-8", name: "Sala Oscura", imageUrl: "https://images.unsplash.com/photo-1461784180009-27c1303a64b6?w=400&q=80" }],
    flashDealEnabled: false,
    flashDealHoursThreshold: null,
    flashDealDiscountPercent: null,
    flashDealApplied: false,
  },
]

// ── Recintos (Venue) ─────────────────────────────────────────────────────────
// Contrato verificado contra el OpenAPI real del backend (GET /v3/api-docs).

export type MockCapacityLayout = "STANDING" | "SEATED" | "MIXED"

export interface MockCapacityConfiguration {
  code: string
  label: string
  layout: MockCapacityLayout
  maxCapacity: number
}

export interface MockCurfewPolicy {
  hardCutoff: string   // "HH:mm" o "HH:mm:ss"
  maxDecibels: number
  restrictedDays: string[]
  notes: string | null
}

export interface MockEvacuationPlan {
  documentAssetId: string
  certifiedCapacity: number | null
  lastReviewedAt: string
  reviewedBy: string | null
}

export type MockLicenseType = "SPECTACLE_PUBLIC" | "NOISE_PERMIT" | "ALCOHOL_SERVICE" | "FIRE_SAFETY" | "OTHER"

export interface MockLicense {
  licenseNumber: string
  type: MockLicenseType
  issuingAuthority: string
  validFrom: string
  validUntil: string
}

export interface MockLoadingDockSpec {
  accessHeightMeters: number | null
  accessWidthMeters: number | null
  maxVehicleWeightKg: number | null
  windowStart: string
  windowEnd: string
  dockCount: number | null
  notes: string | null
}

export interface MockVenue {
  id: string
  createdByPromoterId: string
  externalPlaceId: string | null
  name: string
  street: string
  city: string
  country: string
  latitude: number
  longitude: number
  createdAt: string
  updatedAt: string
  active: boolean
  capacityConfigurations: MockCapacityConfiguration[]
  curfewPolicy: MockCurfewPolicy | null
  evacuationPlan: MockEvacuationPlan | null
  licenses: MockLicense[]
  loadingDockSpec: MockLoadingDockSpec | null
  verificationStatus: "PENDING_VERIFICATION" | "VERIFIED"
  verifiedAt: string | null
}

export interface MockVenueProfile {
  venueId: string
  promoterId: string
  contactName: string | null
  contactPhone: string | null
  contactEmail: string | null
  internalNotes: string | null
  tags: string[]
}

const SEED_VENUES: MockVenue[] = [
  {
    id: "venue-seed-1",
    createdByPromoterId: "mock-promoter-id",
    externalPlaceId: null,
    name: "Razzmatazz",
    street: "Carrer dels Almogàvers, 122",
    city: "Barcelona",
    country: "España",
    latitude: 41.399,
    longitude: 2.190,
    createdAt: new Date(Date.now() - 200 * 24 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 200 * 24 * 3600000).toISOString(),
    active: true,
    capacityConfigurations: [
      { code: "SALA1", label: "Sala 1 · Pista", layout: "STANDING", maxCapacity: 2200 },
      { code: "SALA2", label: "Sala 2 · Grada", layout: "SEATED", maxCapacity: 900 },
    ],
    curfewPolicy: { hardCutoff: "03:00", maxDecibels: 102, restrictedDays: ["SUNDAY"], notes: null },
    evacuationPlan: {
      documentAssetId: "asset-seed-evac-1",
      certifiedCapacity: 2200,
      lastReviewedAt: "2025-01-15",
      reviewedBy: "Bombers de Barcelona",
    },
    licenses: [
      {
        licenseNumber: "LIC-BCN-2024-118",
        type: "SPECTACLE_PUBLIC",
        issuingAuthority: "Ayuntamiento de Barcelona",
        validFrom: "2024-01-15",
        validUntil: "2027-01-15",
      },
    ],
    loadingDockSpec: {
      accessHeightMeters: 4.2,
      accessWidthMeters: 3.5,
      maxVehicleWeightKg: 12000,
      windowStart: "10:00",
      windowEnd: "18:00",
      dockCount: 2,
      notes: "Muelle trasero por Carrer de Pamplona.",
    },
    verificationStatus: "VERIFIED",
    verifiedAt: new Date(Date.now() - 150 * 24 * 3600000).toISOString(),
  },
  {
    id: "venue-seed-2",
    createdByPromoterId: "mock-promoter-id",
    externalPlaceId: null,
    name: "Sala Apolo",
    street: "Carrer Nou de la Rambla, 113",
    city: "Barcelona",
    country: "España",
    latitude: 41.375,
    longitude: 2.169,
    createdAt: new Date(Date.now() - 90 * 24 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 90 * 24 * 3600000).toISOString(),
    active: true,
    capacityConfigurations: [
      { code: "PISTA", label: "Pista", layout: "STANDING", maxCapacity: 400 },
    ],
    curfewPolicy: null,
    evacuationPlan: null,
    licenses: [],
    loadingDockSpec: null,
    verificationStatus: "PENDING_VERIFICATION",
    verifiedAt: null,
  },
]

// ── Shows ────────────────────────────────────────────────────────────────────

export type MockShowStatus =
  | "BORRADOR"
  | "OPCION_HOLD"
  | "CONFIRMADO"
  | "EN_VENTA"
  | "EN_EJECUCION"
  | "FINALIZADO"
  | "LIQUIDADO"
  | "CANCELADO"

export interface MockVenueBooking {
  venueId: string
  venueName: string
  capacityConfigCode: string
  capacityConfigLabel: string
  confirmedCapacity: number
  street?: string
  city?: string
  country?: string
  latitude?: number
  longitude?: number
}

export type MockCostCategory =
  | "VENUE_RENTAL" | "ARTIST_FEES" | "PRODUCTION_TECHNICAL" | "MARKETING"
  | "SECURITY" | "INSURANCE" | "STAFF" | "TICKETING_FEES" | "OTHER"

export interface MockCostLineItem {
  category: MockCostCategory
  label: string
  amount: number
  nature: "FIXED" | "VARIABLE_PER_ATTENDEE"
}

export interface MockFinancialSimulation {
  costLineItems: MockCostLineItem[]
  avgTicketPrice: number
  expectedSelloutPercent: number
  currency: string
}

export interface MockSettlement {
  actualAttendance: number | null
  actualRevenue: number
  actualCosts: number
  netResult: number
  settledAt: string
}

export type MockLogEntryType = "COMMUNICATION" | "DECISION" | "AGREEMENT" | "INCIDENT" | "STATUS_CHANGE" | "NOTE"

export interface MockShowLogEntry {
  id: string
  showId: string
  type: MockLogEntryType
  actor: string
  occurredAt: string
  description: string
  relatedParty: string | null
  attachments: string[]
}

export interface MockShow {
  id: string
  promoterId: string
  name: string
  scheduledDate: string | null
  status: MockShowStatus
  venueBooking: MockVenueBooking | null
  holdPlacedAt: string | null
  holdWindowExpiresAt: string | null
  financialSimulation: MockFinancialSimulation | null
  settlement: MockSettlement | null
  linkedMarketplaceEventId: string | null
  cancellationReason: string | null
  createdAt: string
  updatedAt: string
  timeline: MockShowLogEntry[]
}

const SEED_SHOWS: MockShow[] = [
  {
    id: "show-seed-1",
    promoterId: "mock-promoter-id",
    name: "Judeline — Sala Apolo",
    scheduledDate: new Date(Date.now() + 35 * 24 * 3600000).toISOString(),
    status: "CONFIRMADO",
    venueBooking: {
      venueId: "venue-seed-2",
      venueName: "Sala Apolo",
      capacityConfigCode: "PISTA",
      capacityConfigLabel: "Pista",
      confirmedCapacity: 400,
    },
    holdPlacedAt: null,
    holdWindowExpiresAt: null,
    financialSimulation: {
      costLineItems: [{ category: "VENUE_RENTAL", label: "Alquiler sala", amount: 1200, nature: "FIXED" }],
      avgTicketPrice: 18,
      expectedSelloutPercent: 70,
      currency: "EUR",
    },
    settlement: null,
    linkedMarketplaceEventId: null,
    cancellationReason: null,
    createdAt: new Date(Date.now() - 5 * 24 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 4 * 24 * 3600000).toISOString(),
    timeline: [
      {
        id: "tl-seed-1",
        showId: "show-seed-1",
        type: "STATUS_CHANGE",
        actor: "system",
        description: "Show creado en BORRADOR",
        relatedParty: null,
        attachments: [],
        occurredAt: new Date(Date.now() - 5 * 24 * 3600000).toISOString(),
      },
      {
        id: "tl-seed-2",
        showId: "show-seed-1",
        type: "STATUS_CHANGE",
        actor: "system",
        description: "BORRADOR → CONFIRMADO",
        relatedParty: null,
        attachments: [],
        occurredAt: new Date(Date.now() - 4 * 24 * 3600000).toISOString(),
      },
    ],
  },
]

export interface MockReview {
  reviewId:           string
  eventId:            string
  ticketId:           string
  artistRating:       number
  soundRating:        number
  ambienceRating:     number
  venueRating:        number
  setlistRating:      number
  overallRating:      number
  comment:            string | null
  photoUrl:           string | null
  pointsAwarded:      number
  status:             string
  createdAt:          string
  likeCount:          number
  likedByCurrentUser: boolean
  likedBy:            Set<string>
  authorName:         string
  authorId?:          string | null
  attendanceVerification: "TICKET_VERIFIED" | "UNVERIFIED"
}

const SEED_REVIEWS: MockReview[] = [
  {
    reviewId: "review-seed-1",
    eventId: "event-seed-1",
    ticketId: "ticket-seed-1",
    artistRating: 5, soundRating: 4, ambienceRating: 5, venueRating: 4, setlistRating: 5,
    overallRating: 5,
    comment: "Una noche mágica. La voz de Sevdaliza en directo es algo que no se puede describir con palabras.",
    photoUrl: null,
    pointsAwarded: 150,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 5 * 24 * 3600000).toISOString(),
    likeCount: 12,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "TICKET_VERIFIED",
    authorName: "María G.",
  },
  {
    reviewId: "review-seed-2",
    eventId: "event-seed-1",
    ticketId: "ticket-seed-2",
    artistRating: 4, soundRating: 5, ambienceRating: 4, venueRating: 5, setlistRating: 4,
    overallRating: 4,
    comment: "El sonido del Razzmatazz estuvo impecable. Repertorio muy bien escogido.",
    photoUrl: null,
    pointsAwarded: 100,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 4 * 24 * 3600000).toISOString(),
    likeCount: 7,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "TICKET_VERIFIED",
    authorName: "Carlos M.",
  },
  {
    reviewId: "review-seed-3",
    eventId: "event-seed-1",
    ticketId: "ticket-seed-3",
    artistRating: 5, soundRating: 4, ambienceRating: 3, venueRating: 4, setlistRating: 5,
    overallRating: 4,
    comment: "El aforo estaba bastante lleno y costaba moverse, pero el show compensó con creces.",
    photoUrl: null,
    pointsAwarded: 100,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 3 * 24 * 3600000).toISOString(),
    likeCount: 3,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "TICKET_VERIFIED",
    authorName: "Javier C.",
    authorId: "mock-user-id",
  },
  {
    reviewId: "review-seed-4",
    eventId: "event-seed-1",
    ticketId: "ticket-seed-4",
    artistRating: 5, soundRating: 5, ambienceRating: 5, venueRating: 5, setlistRating: 5,
    overallRating: 5,
    comment: null,
    photoUrl: null,
    pointsAwarded: 50,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 2 * 24 * 3600000).toISOString(),
    likeCount: 1,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "UNVERIFIED",
    authorName: "Lucía P.",
  },
  {
    reviewId: "review-seed-5",
    eventId: "event-seed-1",
    ticketId: "ticket-seed-5",
    artistRating: 3, soundRating: 3, ambienceRating: 4, venueRating: 4, setlistRating: 3,
    overallRating: 3,
    comment: "Bien en general, pero esperaba más energía. La primera parte del set estuvo algo lenta.",
    photoUrl: null,
    pointsAwarded: 100,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 1 * 24 * 3600000).toISOString(),
    likeCount: 0,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "TICKET_VERIFIED",
    authorName: "Ana R.",
    authorId: "mock-user-2-id",
  },
  {
    reviewId: "review-seed-6",
    eventId: "event-seed-2",
    ticketId: "ticket-seed-6",
    artistRating: 5, soundRating: 5, ambienceRating: 5, venueRating: 5, setlistRating: 5,
    overallRating: 5,
    comment: "C. Tangana es otro nivel. El Wizink entero cantando cada canción. Histórico.",
    photoUrl: null,
    pointsAwarded: 150,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 6 * 24 * 3600000).toISOString(),
    likeCount: 24,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "TICKET_VERIFIED",
    authorName: "Andrés V.",
  },
  {
    reviewId: "review-seed-7",
    eventId: "event-seed-4",
    ticketId: "ticket-seed-7",
    artistRating: 5, soundRating: 4, ambienceRating: 5, venueRating: 4, setlistRating: 5,
    overallRating: 5,
    comment: "Bad Gyal desatada, el Razzmatazz entero bailando sin parar.",
    photoUrl: null,
    pointsAwarded: 120,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 8 * 24 * 3600000).toISOString(),
    likeCount: 5,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "TICKET_VERIFIED",
    authorName: "Javier C.",
    authorId: "mock-user-id",
  },
  {
    reviewId: "review-seed-8",
    eventId: "event-seed-6",
    ticketId: "ticket-seed-8",
    artistRating: 5, soundRating: 5, ambienceRating: 4, venueRating: 4, setlistRating: 5,
    overallRating: 5,
    comment: "Judeline hipnotiza. Descubrimiento del año.",
    photoUrl: null,
    pointsAwarded: 120,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 18 * 24 * 3600000).toISOString(),
    likeCount: 9,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "TICKET_VERIFIED",
    authorName: "Javier C.",
    authorId: "mock-user-id",
  },
  {
    reviewId: "review-seed-9",
    eventId: "event-seed-3",
    ticketId: "ticket-seed-9",
    artistRating: 4, soundRating: 4, ambienceRating: 5, venueRating: 4, setlistRating: 4,
    overallRating: 4,
    comment: "Concierto pequeño pero muy sentido, Rusowsky promete.",
    photoUrl: null,
    pointsAwarded: 90,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 6 * 24 * 3600000).toISOString(),
    likeCount: 2,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "TICKET_VERIFIED",
    authorName: "Ana R.",
    authorId: "mock-user-2-id",
  },
  {
    reviewId: "review-seed-10",
    eventId: "event-seed-6",
    ticketId: "ticket-seed-10",
    artistRating: 5, soundRating: 4, ambienceRating: 5, venueRating: 5, setlistRating: 5,
    overallRating: 5,
    comment: "La fusión de flamenco y electrónica de Judeline es una pasada en directo.",
    photoUrl: null,
    pointsAwarded: 120,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 17 * 24 * 3600000).toISOString(),
    likeCount: 6,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "TICKET_VERIFIED",
    authorName: "Ana R.",
    authorId: "mock-user-2-id",
  },
  {
    reviewId: "review-seed-11",
    eventId: "event-seed-2",
    ticketId: "ticket-seed-11",
    artistRating: 5, soundRating: 5, ambienceRating: 4, venueRating: 5, setlistRating: 5,
    overallRating: 5,
    comment: "El Madrileño en estado puro, un show enorme.",
    photoUrl: null,
    pointsAwarded: 150,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 5 * 24 * 3600000).toISOString(),
    likeCount: 15,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "TICKET_VERIFIED",
    authorName: "Diego F.",
    authorId: "mock-user-3-id",
  },
  {
    reviewId: "review-seed-12",
    eventId: "event-seed-7",
    ticketId: "ticket-seed-12",
    artistRating: 4, soundRating: 4, ambienceRating: 4, venueRating: 4, setlistRating: 5,
    overallRating: 4,
    comment: "Rap con clase, el toque de jazz le da otra dimensión.",
    photoUrl: null,
    pointsAwarded: 90,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 28 * 24 * 3600000).toISOString(),
    likeCount: 3,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "TICKET_VERIFIED",
    authorName: "Diego F.",
    authorId: "mock-user-3-id",
  },
  {
    reviewId: "review-seed-13",
    eventId: "event-seed-5",
    ticketId: "ticket-seed-13",
    artistRating: 5, soundRating: 5, ambienceRating: 5, venueRating: 5, setlistRating: 5,
    overallRating: 5,
    comment: "Kase.O en Sevilla es sagrado. Noche histórica.",
    photoUrl: null,
    pointsAwarded: 150,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 9 * 24 * 3600000).toISOString(),
    likeCount: 20,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "TICKET_VERIFIED",
    authorName: "Diego F.",
    authorId: "mock-user-3-id",
  },
  {
    reviewId: "review-seed-14",
    eventId: "event-seed-8",
    ticketId: "ticket-seed-14",
    artistRating: 4, soundRating: 3, ambienceRating: 5, venueRating: 3, setlistRating: 4,
    overallRating: 4,
    comment: "Sala pequeña, directo crudo y honesto.",
    photoUrl: null,
    pointsAwarded: 80,
    status: "APPROVED",
    createdAt: new Date(Date.now() - 11 * 24 * 3600000).toISOString(),
    likeCount: 1,
    likedByCurrentUser: false,
    likedBy: new Set(),
    attendanceVerification: "TICKET_VERIFIED",
    authorName: "Diego F.",
    authorId: "mock-user-3-id",
  },
]

// ── Setlists colaborativos ───────────────────────────────────────────────────

export interface MockSetlistSong {
  songId:         string
  eventId:        string
  artist:         string
  track:          string
  spotifyTrackId: string | null
  proposedBy:     string
  upvotedBy:      Set<string>
}

/** Nombres de demo para los userId de los tokens mock (ver app/api/v1/auth/login). */
const MOCK_USER_NAMES: Record<string, string> = {
  "mock-user-id":      "Javier C.",
  "mock-user-2-id":    "Ana R.",
  "mock-user-3-id":    "Diego F.",
  "mock-promoter-id":  "Promotora GresK",
  "mock-admin-id":     "Admin",
}

const SEED_SETLIST_SONGS: MockSetlistSong[] = [
  {
    songId: "setlist-song-seed-1",
    eventId: "event-seed-1",
    artist: "Sevdaliza",
    track: "Human",
    spotifyTrackId: null,
    proposedBy: "mock-user-id",
    upvotedBy: new Set(["mock-user-2-id"]),
  },
  {
    songId: "setlist-song-seed-2",
    eventId: "event-seed-1",
    artist: "Sevdaliza",
    track: "Alibi",
    spotifyTrackId: null,
    proposedBy: "mock-user-2-id",
    upvotedBy: new Set(),
  },
]

// ── Emails ─────────────────────────────────────────────────────────────────

export interface MockEmail {
  id: string
  promoterId: string
  eventId: string | null
  messageIdExternal: string
  threadIdExternal: string
  fromAddress: string
  fromName: string | null
  toAddresses: string[]
  subject: string
  bodyText: string
  bodyHtml: string | null
  classification: string
  classificationConfidence: number
  processingStatus: string
  receivedAt: string
  processedAt: string | null
}

export interface MockDraft {
  id: string
  emailId: string
  promoterId: string
  draftType: string
  subject: string
  body: string
  editedBody: string | null
  status: string
  approvedAt: string | null
  sentAt: string | null
  createdAt: string
}

export interface MockRiderVersion {
  id: string
  eventId: string
  promoterId: string
  versionNumber: number
  sourceEmailId: string | null
  riderData: Record<string, unknown>
  diffFromPrev: Record<string, unknown> | null
  createdBy: string
  notes: string | null
  createdAt: string
}

const SEED_EMAILS: MockEmail[] = [
  {
    id: "email-seed-1",
    promoterId: "mock-promoter-id",
    eventId: "event-seed-1",
    messageIdExternal: "msg-ext-1@gmail.com",
    threadIdExternal: "thread-ext-1",
    fromAddress: "booking@sevdaliza.com",
    fromName: "Sevdaliza Management",
    toAddresses: ["promotor@gresk.es"],
    subject: "Re: Rider técnico — Razzmatazz 20 JUN",
    bodyText:
      "Hola,\n\nTe enviamos el rider técnico actualizado para la fecha del 20 de junio en Razzmatazz.\n\nSistema de PA: Line Array 10kW mínimo\nMónitores: 6 wedge en escenario\nMesas de mezcla: SSL Live 6 (FOH y monitor)\nIluminación: Moving heads × 12, haze machine\nHospitalidad: 2 camerinos con catering vegano, 2 habitaciones de hotel 4*\n\nConfirmadme disponibilidad de backline.\n\nSaludos,\nEquipo Sevdaliza",
    bodyHtml: null,
    classification: "RIDER",
    classificationConfidence: 0.97,
    processingStatus: "DONE",
    receivedAt: new Date(Date.now() - 2 * 3600000).toISOString(),
    processedAt: new Date(Date.now() - 2 * 3600000 + 8000).toISOString(),
  },
  {
    id: "email-seed-2",
    promoterId: "mock-promoter-id",
    eventId: "event-seed-2",
    messageIdExternal: "msg-ext-2@gmail.com",
    threadIdExternal: "thread-ext-2",
    fromAddress: "management@ctangana.com",
    fromName: "C. Tangana Management",
    toAddresses: ["promotor@gresk.es"],
    subject: "Propuesta caché — Wizink Center",
    bodyText:
      "Buenos días,\n\nRespecto a la actuación en el Wizink Center, el caché acordado es de 85.000€ + IVA, pagadero en dos plazos: 50% a la firma del contrato y 50% 48h antes del evento.\n\nNecesitamos confirmar antes del viernes.\n\nAtentamente,\nGestión C. Tangana",
    bodyHtml: null,
    classification: "CACHE",
    classificationConfidence: 0.94,
    processingStatus: "DONE",
    receivedAt: new Date(Date.now() - 5 * 3600000).toISOString(),
    processedAt: new Date(Date.now() - 5 * 3600000 + 6000).toISOString(),
  },
  {
    id: "email-seed-3",
    promoterId: "mock-promoter-id",
    eventId: "event-seed-1",
    messageIdExternal: "msg-ext-3@gmail.com",
    threadIdExternal: "thread-ext-1",
    fromAddress: "booking@sevdaliza.com",
    fromName: "Sevdaliza Management",
    toAddresses: ["promotor@gresk.es"],
    subject: "Re: Re: Rider técnico — confirmación soundcheck",
    bodyText:
      "Perfecto. Confirmamos soundcheck a las 17:00h. La banda llegará a las 15:30h para montaje.\n\nPor favor, aseguraos de que el catering esté listo antes de las 16h.\n\nGracias",
    bodyHtml: null,
    classification: "HORARIO",
    classificationConfidence: 0.91,
    processingStatus: "DONE",
    receivedAt: new Date(Date.now() - 1 * 3600000).toISOString(),
    processedAt: new Date(Date.now() - 1 * 3600000 + 5000).toISOString(),
  },
  {
    id: "email-seed-4",
    promoterId: "mock-promoter-id",
    eventId: null,
    messageIdExternal: "msg-ext-4@gmail.com",
    threadIdExternal: "thread-ext-4",
    fromAddress: "booking@nuevaartista.com",
    fromName: "Nueva Artista Booking",
    toAddresses: ["promotor@gresk.es"],
    subject: "Propuesta colaboración festival verano",
    bodyText:
      "Hola, nos gustaría proponer una actuación de nuestra artista para tu festival de verano. ¿Podemos hablar esta semana?",
    bodyHtml: null,
    classification: "OTRO",
    classificationConfidence: 0.72,
    processingStatus: "DONE",
    receivedAt: new Date(Date.now() - 12 * 3600000).toISOString(),
    processedAt: new Date(Date.now() - 12 * 3600000 + 4000).toISOString(),
  },
  {
    id: "email-seed-5",
    promoterId: "mock-promoter-id",
    eventId: "event-seed-2",
    messageIdExternal: "msg-ext-5@gmail.com",
    threadIdExternal: "thread-ext-5",
    fromAddress: "produccion@wizink.es",
    fromName: "Producción Wizink Center",
    toAddresses: ["promotor@gresk.es"],
    subject: "Documentación técnica — Wizink Center",
    bodyText:
      "Adjuntamos el protocolo de carga/descarga y los accesos para el día del evento. La entrada de producción es por Puerta 7. Necesitamos lista de crew antes del miércoles.",
    bodyHtml: null,
    classification: "LOGISTICA",
    classificationConfidence: 0.88,
    processingStatus: "DONE",
    receivedAt: new Date(Date.now() - 24 * 3600000).toISOString(),
    processedAt: new Date(Date.now() - 24 * 3600000 + 7000).toISOString(),
  },
  {
    id: "email-seed-6",
    promoterId: "mock-promoter-id",
    eventId: null,
    messageIdExternal: "msg-ext-6@gmail.com",
    threadIdExternal: "thread-ext-6",
    fromAddress: "noreply@someservice.com",
    fromName: "Some Service",
    toAddresses: ["promotor@gresk.es"],
    subject: "Newsletter semanal",
    bodyText: "Novedades de la industria musical esta semana...",
    bodyHtml: null,
    classification: "OTRO",
    classificationConfidence: 0.55,
    processingStatus: "FAILED",
    receivedAt: new Date(Date.now() - 36 * 3600000).toISOString(),
    processedAt: null,
  },
]

const SEED_DRAFTS: MockDraft[] = [
  {
    id: "draft-seed-1",
    emailId: "email-seed-1",
    promoterId: "mock-promoter-id",
    draftType: "RIDER_CONFIRMATION",
    subject: "Re: Rider técnico — Razzmatazz 20 JUN",
    body:
      "Hola equipo Sevdaliza,\n\nHemos recibido el rider técnico y confirmamos disponibilidad de los siguientes elementos:\n\n✓ Sistema PA Line Array 10kW — DISPONIBLE\n✓ 6 monitores wedge — DISPONIBLE\n✓ Mesa SSL Live 6 FOH — DISPONIBLE\n✓ Moving heads × 12 — DISPONIBLE\n✓ Haze machine — DISPONIBLE\n\nRespecto a la hospitalidad, los 2 camerinos con catering vegano y las habitaciones de hotel 4* están confirmados.\n\nQuedamos a vuestra disposición para cualquier consulta adicional.\n\nSaludos,\nEquipo GresK",
    editedBody: null,
    status: "PENDING_REVIEW",
    approvedAt: null,
    sentAt: null,
    createdAt: new Date(Date.now() - 2 * 3600000 + 10000).toISOString(),
  },
  {
    id: "draft-seed-2",
    emailId: "email-seed-2",
    promoterId: "mock-promoter-id",
    draftType: "CACHE_RESPONSE",
    subject: "Re: Propuesta caché — Wizink Center",
    body:
      "Hola,\n\nHemos revisado la propuesta de caché de 85.000€ + IVA para la actuación en el Wizink Center.\n\nAceptamos las condiciones de pago en dos plazos: 50% a la firma y 50% 48h antes del evento.\n\nProcederemos a la redacción del contrato esta semana. ¿Podéis confirmar los datos fiscales para incluirlos en el contrato?\n\nSaludos,\nEquipo GresK",
    editedBody: null,
    status: "PENDING_REVIEW",
    approvedAt: null,
    sentAt: null,
    createdAt: new Date(Date.now() - 5 * 3600000 + 8000).toISOString(),
  },
]

const SEED_RIDER_VERSIONS: MockRiderVersion[] = [
  {
    id: "rider-version-seed-1",
    eventId: "event-seed-1",
    promoterId: "mock-promoter-id",
    versionNumber: 1,
    sourceEmailId: "email-seed-1",
    riderData: {
      pa_system: "Line Array 10kW mínimo",
      monitores: "6 wedge en escenario",
      mesas_mezcla: "SSL Live 6 (FOH y monitor)",
      iluminacion: "Moving heads × 12, haze machine",
      hospitalidad: "2 camerinos con catering vegano, 2 habitaciones hotel 4*",
    },
    diffFromPrev: null,
    createdBy: "AI",
    notes: "Extraído automáticamente del email de rider técnico",
    createdAt: new Date(Date.now() - 2 * 3600000 + 12000).toISOString(),
  },
]

// ── Gmail connection state ──────────────────────────────────────────────────

export interface MockGmailConnection {
  connected: boolean
  gmailAddress: string | null
}

// ── Agenda ─────────────────────────────────────────────────────────────────

export interface MockAgendaEntry {
  id: string
  promoterId: string
  type: "TASK" | "APPOINTMENT" | "REMINDER"
  title: string
  description: string | null
  startAt: string | null
  endAt: string | null
  allDay: boolean
  completed: boolean
  color: string | null
  label: string | null
  seriesId: string | null
  reminderMinutesBefore: number | null
  linkedEntityType: "EVENT" | null
  linkedEntityId: string | null
  recurrenceFrequency: string | null
  recurrenceInterval: number | null
  recurrenceCount: number | null
  recurrenceUntil: string | null
  recurrenceByDay: string[] | null
  recurrenceByMonthDay: number | null
  createdAt: string
  updatedAt: string
}

// ── Journal ──────────────────────────────────────────────────────────────

export type DatePrecision = "EXACT_DATE" | "MONTH" | "YEAR"
export type JournalVisibility = "PRIVATE" | "PUBLIC"
export type JournalMediaType = "PHOTO" | "VIDEO"

export interface MockJournalCriterion {
  label: string
  value: number
}

export interface MockJournalEntry {
  entryId: string
  userId: string
  artistName: string | null
  artistId: string | null
  date: string
  datePrecision: DatePrecision
  venueName: string | null
  city: string | null
  eventId: string | null
  notes: string | null
  criteria: MockJournalCriterion[]
  genre: string | null
  visibility: JournalVisibility
  source: "MANUAL" | "BULK_IMPORT"
  createdAt: string
  updatedAt: string
}

export interface MockJournalMedia {
  mediaId: string
  entryId: string
  mediaType: JournalMediaType
  url: string
  displayOrder: number
  durationSeconds: number | null
}

const SEED_JOURNAL_ENTRIES: MockJournalEntry[] = [
  {
    entryId: "entry-seed-1",
    userId: "mock-user-id",
    artistName: "Sevdaliza",
    artistId: "artist-seed-1",
    date: "2025-06-20",
    datePrecision: "EXACT_DATE",
    venueName: "Razzmatazz",
    city: "Barcelona",
    eventId: "event-seed-1",
    notes: "Una noche mágica, la voz en directo era otra cosa.",
    criteria: [
      { label: "Sonido", value: 5 },
      { label: "Ambiente", value: 4 },
    ],
    genre: "ELECTRONIC",
    visibility: "PUBLIC",
    source: "MANUAL",
    createdAt: new Date(Date.now() - 20 * 24 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 20 * 24 * 3600000).toISOString(),
  },
  {
    entryId: "entry-seed-2",
    userId: "mock-user-id",
    artistName: "Bonobo",
    artistId: null,
    date: "2020-05-01",
    datePrecision: "MONTH",
    venueName: null,
    city: "Madrid",
    eventId: null,
    notes: null,
    criteria: [],
    genre: "ELECTRONIC",
    visibility: "PRIVATE",
    source: "MANUAL",
    createdAt: new Date(Date.now() - 200 * 24 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 200 * 24 * 3600000).toISOString(),
  },
  {
    entryId: "entry-seed-3",
    userId: "mock-user-id",
    artistName: "Concierto sorpresa en la playa",
    artistId: null,
    date: "2018-01-01",
    datePrecision: "YEAR",
    venueName: null,
    city: null,
    eventId: null,
    notes: "No recuerdo el nombre del artista, pero fue inolvidable.",
    criteria: [],
    genre: "SURPRISE",
    visibility: "PRIVATE",
    source: "MANUAL",
    createdAt: new Date(Date.now() - 300 * 24 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 300 * 24 * 3600000).toISOString(),
  },
  {
    entryId: "entry-seed-4",
    userId: "mock-user-2-id",
    artistName: "C. Tangana",
    artistId: "artist-seed-2",
    date: "2026-08-19",
    datePrecision: "EXACT_DATE",
    venueName: "Wizink Center",
    city: "Madrid",
    eventId: "event-seed-2",
    notes: "El Wizink entero cantando cada canción.",
    criteria: [
      { label: "Repertorio", value: 5 },
      { label: "Público", value: 5 },
    ],
    genre: "TRAP",
    visibility: "PUBLIC",
    source: "MANUAL",
    createdAt: new Date(Date.now() - 7 * 24 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 7 * 24 * 3600000).toISOString(),
  },
  {
    entryId: "entry-seed-5",
    userId: "mock-user-2-id",
    artistName: "Rosalía",
    artistId: null,
    date: "2024-11-02",
    datePrecision: "EXACT_DATE",
    venueName: "Palau Sant Jordi",
    city: "Barcelona",
    eventId: null,
    notes: null,
    criteria: [{ label: "Puesta en escena", value: 5 }],
    genre: "FLAMENCO",
    visibility: "PUBLIC",
    source: "MANUAL",
    createdAt: new Date(Date.now() - 90 * 24 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 90 * 24 * 3600000).toISOString(),
  },
]

const SEED_JOURNAL_MEDIA: MockJournalMedia[] = [
  {
    mediaId: "media-seed-1",
    entryId: "entry-seed-1",
    mediaType: "PHOTO",
    url: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=80",
    displayOrder: 0,
    durationSeconds: null,
  },
  {
    mediaId: "media-seed-2",
    entryId: "entry-seed-1",
    mediaType: "PHOTO",
    url: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&q=80",
    displayOrder: 1,
    durationSeconds: null,
  },
]

// ── Curated Lists ────────────────────────────────────────────────────────

export type ListVisibility = "PRIVATE" | "PUBLIC"
export type ListEntryType = "JOURNAL_ENTRY" | "VERIFIED_REVIEW"

export interface MockCuratedList {
  listId: string
  ownerId: string
  title: string
  description: string | null
  visibility: ListVisibility
  createdAt: string
  updatedAt: string
}

export interface MockCuratedListItem {
  itemId: string
  listId: string
  entryType: ListEntryType
  entryId: string
  position: number
  addedAt: string
}

export interface MockListFollow {
  listId: string
  userId: string
  followedAt: string
}

const SEED_CURATED_LISTS: MockCuratedList[] = [
  {
    listId: "list-seed-1",
    ownerId: "mock-user-id",
    title: "Mis mejores noches de electrónica",
    description: "Los directos que más me han marcado.",
    visibility: "PUBLIC",
    createdAt: new Date(Date.now() - 15 * 24 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 15 * 24 * 3600000).toISOString(),
  },
  {
    listId: "list-seed-2",
    ownerId: "mock-user-id",
    title: "Borrador privado",
    description: null,
    visibility: "PRIVATE",
    createdAt: new Date(Date.now() - 5 * 24 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 24 * 3600000).toISOString(),
  },
  {
    listId: "list-seed-3",
    ownerId: "mock-user-2-id",
    title: "Lo mejor del trap en directo",
    description: "Conciertos que hay que vivir al menos una vez.",
    visibility: "PUBLIC",
    createdAt: new Date(Date.now() - 10 * 24 * 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 10 * 24 * 3600000).toISOString(),
  },
]

const SEED_CURATED_LIST_ITEMS: MockCuratedListItem[] = [
  {
    itemId: "list-item-seed-1",
    listId: "list-seed-1",
    entryType: "JOURNAL_ENTRY",
    entryId: "entry-seed-1",
    position: 0,
    addedAt: new Date(Date.now() - 15 * 24 * 3600000).toISOString(),
  },
  {
    itemId: "list-item-seed-2",
    listId: "list-seed-1",
    entryType: "VERIFIED_REVIEW",
    entryId: "review-seed-1",
    position: 1,
    addedAt: new Date(Date.now() - 14 * 24 * 3600000).toISOString(),
  },
  {
    itemId: "list-item-seed-3",
    listId: "list-seed-3",
    entryType: "JOURNAL_ENTRY",
    entryId: "entry-seed-4",
    position: 0,
    addedAt: new Date(Date.now() - 10 * 24 * 3600000).toISOString(),
  },
]

const SEED_LIST_FOLLOWS: MockListFollow[] = []

// ── Tendencias: Feed Sources & Chronicles ───────────────────────────────────

export type FeedSourceStatus = "PENDING_APPROVAL" | "APPROVED" | "REJECTED"

export interface MockFeedSource {
  id: string
  name: string
  feedUrl: string
  sourceUrl: string | null
  status: FeedSourceStatus
  requestedAt: string
  reviewedAt: string | null
  lastFetchedAt: string | null
}

export interface MockChronicle {
  id: string
  feedSourceId: string
  title: string
  excerpt: string
  link: string
  sourceName: string
  sourceUrl: string
  originalPublishedAt: string
  ingestedAt: string
  hidden: boolean
}

const SEED_FEED_SOURCES: MockFeedSource[] = [
  {
    id: "feed-source-seed-1",
    name: "Mondo Sonoro",
    feedUrl: "https://www.mondosonoro.com/feed/",
    sourceUrl: "https://mondosonoro.com",
    status: "APPROVED",
    requestedAt: new Date(Date.now() - 40 * 24 * 3600000).toISOString(),
    reviewedAt: new Date(Date.now() - 39 * 24 * 3600000).toISOString(),
    lastFetchedAt: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
  {
    id: "feed-source-seed-2",
    name: "Rockdelux",
    feedUrl: "https://www.rockdelux.com/feed/",
    sourceUrl: "https://rockdelux.com",
    status: "APPROVED",
    requestedAt: new Date(Date.now() - 35 * 24 * 3600000).toISOString(),
    reviewedAt: new Date(Date.now() - 34 * 24 * 3600000).toISOString(),
    lastFetchedAt: new Date(Date.now() - 5 * 3600000).toISOString(),
  },
  {
    id: "feed-source-seed-3",
    name: "Binaural FM",
    feedUrl: "https://binauralfm.com/feed/",
    sourceUrl: "https://binauralfm.com",
    status: "PENDING_APPROVAL",
    requestedAt: new Date(Date.now() - 1 * 24 * 3600000).toISOString(),
    reviewedAt: null,
    lastFetchedAt: null,
  },
]

const SEED_CHRONICLES: MockChronicle[] = [
  {
    id: "chronicle-seed-1",
    feedSourceId: "feed-source-seed-1",
    title: "Sevdaliza incendia el escenario en su gira europea",
    excerpt: "La artista iraní-holandesa ofreció un directo visceral que confirma su estatus de referente electrónico.",
    link: "https://mondosonoro.com/noticias/sevdaliza-gira-europea",
    sourceName: "Mondo Sonoro",
    sourceUrl: "https://mondosonoro.com",
    originalPublishedAt: new Date(Date.now() - 2 * 24 * 3600000).toISOString(),
    ingestedAt: new Date(Date.now() - 2 * 24 * 3600000 + 1800000).toISOString(),
    hidden: false,
  },
  {
    id: "chronicle-seed-2",
    feedSourceId: "feed-source-seed-1",
    title: "C. Tangana confirma nuevas fechas en salas pequeñas",
    excerpt: "El madrileño vuelve a los formatos íntimos tras el éxito de su última gira de estadios.",
    link: "https://mondosonoro.com/noticias/c-tangana-salas-pequenas",
    sourceName: "Mondo Sonoro",
    sourceUrl: "https://mondosonoro.com",
    originalPublishedAt: new Date(Date.now() - 5 * 24 * 3600000).toISOString(),
    ingestedAt: new Date(Date.now() - 5 * 24 * 3600000 + 1800000).toISOString(),
    hidden: false,
  },
  {
    id: "chronicle-seed-3",
    feedSourceId: "feed-source-seed-1",
    title: "El techno vuelve a llenar las salas de Barcelona",
    excerpt: "La escena electrónica catalana vive un repunte de aforos que no se veía desde antes de la pandemia.",
    link: "https://mondosonoro.com/noticias/techno-barcelona-repunte",
    sourceName: "Mondo Sonoro",
    sourceUrl: "https://mondosonoro.com",
    originalPublishedAt: new Date(Date.now() - 9 * 24 * 3600000).toISOString(),
    ingestedAt: new Date(Date.now() - 9 * 24 * 3600000 + 1800000).toISOString(),
    hidden: false,
  },
  {
    id: "chronicle-seed-4",
    feedSourceId: "feed-source-seed-2",
    title: "Crítica: el directo que reinventó el flamenco urbano",
    excerpt: "Una noche que mezcló tradición y vanguardia sin que sonara a impostura en ningún momento.",
    link: "https://rockdelux.com/criticas/flamenco-urbano-directo",
    sourceName: "Rockdelux",
    sourceUrl: "https://rockdelux.com",
    originalPublishedAt: new Date(Date.now() - 3 * 24 * 3600000).toISOString(),
    ingestedAt: new Date(Date.now() - 3 * 24 * 3600000 + 1800000).toISOString(),
    hidden: false,
  },
  {
    id: "chronicle-seed-5",
    feedSourceId: "feed-source-seed-2",
    title: "Las salas medianas, las grandes beneficiadas de la temporada",
    excerpt: "Los aforos de entre 500 y 2.000 personas concentran el mayor crecimiento de ventas del año.",
    link: "https://rockdelux.com/reportajes/salas-medianas-temporada",
    sourceName: "Rockdelux",
    sourceUrl: "https://rockdelux.com",
    originalPublishedAt: new Date(Date.now() - 7 * 24 * 3600000).toISOString(),
    ingestedAt: new Date(Date.now() - 7 * 24 * 3600000 + 1800000).toISOString(),
    hidden: false,
  },
  {
    id: "chronicle-seed-6",
    feedSourceId: "feed-source-seed-2",
    title: "Radiografía del trap español a mitad de año",
    excerpt: "El género se estabiliza tras dos años de crecimiento explosivo, según los datos de la industria.",
    link: "https://rockdelux.com/reportajes/trap-espanol-mitad-ano",
    sourceName: "Rockdelux",
    sourceUrl: "https://rockdelux.com",
    originalPublishedAt: new Date(Date.now() - 12 * 24 * 3600000).toISOString(),
    ingestedAt: new Date(Date.now() - 12 * 24 * 3600000 + 1800000).toISOString(),
    hidden: false,
  },
]

// ── Discovery: demand signals ("quiero que vengan a mi ciudad") ─────────────

export interface MockDemandSignal {
  artistId: string
  userId: string
  city: string
}

// ── Global persistence across HMR ──────────────────────────────────────────

const g = global as typeof global & {
  _mockArtists?: MockArtist[]
  _mockEvents?: MockEvent[]
  _mockReviews?: MockReview[]
  _mockAgenda?: MockAgendaEntry[]
  _mockEmails?: MockEmail[]
  _mockDrafts?: MockDraft[]
  _mockRiderVersions?: MockRiderVersion[]
  _mockGmailConnection?: MockGmailConnection
  _mockJournalEntries?: MockJournalEntry[]
  _mockJournalMedia?: MockJournalMedia[]
  _mockCuratedLists?: MockCuratedList[]
  _mockCuratedListItems?: MockCuratedListItem[]
  _mockListFollows?: MockListFollow[]
  _mockFeedSources?: MockFeedSource[]
  _mockChronicles?: MockChronicle[]
  _mockDemandSignals?: MockDemandSignal[]
  _mockVenues?: MockVenue[]
  _mockVenueProfiles?: MockVenueProfile[]
  _mockShows?: MockShow[]
  _mockSetlistSongs?: MockSetlistSong[]
  _mockSetlistStatuses?: Record<string, "DRAFT" | "CONFIRMED">
  _mockMusicDnaCards?: MockMusicDnaCard[]
  _mockMusicDnaCardShares?: MockMusicDnaCardShare[]
}

if (!g._mockArtists)         g._mockArtists         = [...SEED_ARTISTS]
if (!g._mockEvents)          g._mockEvents           = [...SEED_EVENTS]
if (!g._mockReviews)         g._mockReviews          = SEED_REVIEWS.map((r) => ({ ...r, likedBy: new Set<string>() }))
if (!g._mockAgenda)          g._mockAgenda           = []
if (!g._mockEmails)          g._mockEmails           = [...SEED_EMAILS]
if (!g._mockDrafts)          g._mockDrafts           = [...SEED_DRAFTS]
if (!g._mockRiderVersions)   g._mockRiderVersions    = [...SEED_RIDER_VERSIONS]
if (!g._mockGmailConnection) g._mockGmailConnection  = { connected: true, gmailAddress: "promotor@gresk.es" }
if (!g._mockJournalEntries)     g._mockJournalEntries     = [...SEED_JOURNAL_ENTRIES]
if (!g._mockJournalMedia)       g._mockJournalMedia       = [...SEED_JOURNAL_MEDIA]
if (!g._mockCuratedLists)       g._mockCuratedLists       = [...SEED_CURATED_LISTS]
if (!g._mockCuratedListItems)   g._mockCuratedListItems   = [...SEED_CURATED_LIST_ITEMS]
if (!g._mockListFollows)        g._mockListFollows        = [...SEED_LIST_FOLLOWS]
if (!g._mockFeedSources)        g._mockFeedSources        = [...SEED_FEED_SOURCES]
if (!g._mockChronicles)         g._mockChronicles         = [...SEED_CHRONICLES]
if (!g._mockDemandSignals)      g._mockDemandSignals      = []
if (!g._mockVenues)             g._mockVenues             = [...SEED_VENUES]
if (!g._mockVenueProfiles)      g._mockVenueProfiles      = []
if (!g._mockShows)              g._mockShows              = [...SEED_SHOWS]
if (!g._mockSetlistSongs)       g._mockSetlistSongs       = SEED_SETLIST_SONGS.map((s) => ({ ...s, upvotedBy: new Set(s.upvotedBy) }))
if (!g._mockSetlistStatuses)    g._mockSetlistStatuses    = {}
if (!g._mockMusicDnaCards)      g._mockMusicDnaCards      = []
if (!g._mockMusicDnaCardShares) g._mockMusicDnaCardShares = []

export const HOLD_WINDOW_MS = 5 * 60 * 1000

/** Si el show está en OPCION_HOLD y su ventana ha caducado, lo devuelve a BORRADOR. */
function resolveHoldExpiry(show: MockShow): MockShow {
  if (
    show.status === "OPCION_HOLD" &&
    show.holdWindowExpiresAt &&
    new Date(show.holdWindowExpiresAt).getTime() < Date.now()
  ) {
    show.status = "BORRADOR"
    show.holdWindowExpiresAt = null
    show.timeline.push({
      id: randomUUID(),
      showId: show.id,
      type: "STATUS_CHANGE",
      actor: "system",
      description: "OPCION_HOLD caducado → BORRADOR",
      relatedParty: null,
      attachments: [],
      occurredAt: new Date().toISOString(),
    })
  }
  return show
}

export function toVenueResponse(venue: MockVenue) {
  return {
    id: venue.id,
    createdByPromoterId: venue.createdByPromoterId,
    externalPlaceId: venue.externalPlaceId,
    name: venue.name,
    address: {
      street: venue.street,
      city: venue.city,
      country: venue.country,
      latitude: venue.latitude,
      longitude: venue.longitude,
    },
    capacityConfigurations: venue.capacityConfigurations,
    curfewPolicy: venue.curfewPolicy,
    evacuationPlan: venue.evacuationPlan,
    licenses: venue.licenses,
    loadingDockSpec: venue.loadingDockSpec,
    active: venue.active,
    verificationStatus: venue.verificationStatus,
    verifiedAt: venue.verifiedAt,
    createdAt: venue.createdAt,
    updatedAt: venue.updatedAt,
  }
}

/** Transiciones válidas de la máquina de estados del Show — origen(es) → acción. */
export const SHOW_TRANSITIONS: Record<string, { from: MockShowStatus[]; to: MockShowStatus }> = {
  hold:            { from: ["BORRADOR"], to: "OPCION_HOLD" },
  confirm:         { from: ["BORRADOR", "OPCION_HOLD"], to: "CONFIRMADO" },
  "open-sales":    { from: ["CONFIRMADO"], to: "EN_VENTA" },
  "start-execution": { from: ["EN_VENTA"], to: "EN_EJECUCION" },
  finish:          { from: ["EN_EJECUCION"], to: "FINALIZADO" },
  settle:          { from: ["FINALIZADO"], to: "LIQUIDADO" },
  cancel:          {
    from: ["BORRADOR", "OPCION_HOLD", "CONFIRMADO", "EN_VENTA"],
    to: "CANCELADO",
  },
}

export function toShowResponse(show: MockShow) {
  return {
    id: show.id,
    promoterId: show.promoterId,
    name: show.name,
    scheduledDate: show.scheduledDate,
    status: show.status,
    venueBooking: show.venueBooking,
    holdWindow: show.holdWindowExpiresAt
      ? { placedAt: show.holdPlacedAt, expiresAt: show.holdWindowExpiresAt, expired: false }
      : null,
    financialSimulation: show.financialSimulation,
    settlement: show.settlement,
    linkedMarketplaceEventId: show.linkedMarketplaceEventId,
    cancellationReason: show.cancellationReason,
    createdAt: show.createdAt,
    updatedAt: show.updatedAt,
  }
}

export function toSetlistResponse(eventId: string, userId: string | null) {
  const songs = g._mockSetlistSongs!
    .filter((s) => s.eventId === eventId)
    .map((s) => ({
      songId: s.songId,
      artist: s.artist,
      track: s.track,
      spotifyTrackId: s.spotifyTrackId,
      proposedBy: MOCK_USER_NAMES[s.proposedBy] ?? s.proposedBy,
      upvotes: s.upvotedBy.size,
      upvotedByCurrentUser: userId ? s.upvotedBy.has(userId) : false,
    }))
    .sort((a, b) => b.upvotes - a.upvotes)

  return {
    eventId,
    status: g._mockSetlistStatuses![eventId] ?? "DRAFT",
    songs,
  }
}

export const store = {
  get artists()        { return g._mockArtists! },
  get events()         { return g._mockEvents! },
  get reviews()        { return g._mockReviews! },
  get agenda()         { return g._mockAgenda! },
  get emails()         { return g._mockEmails! },
  get drafts()         { return g._mockDrafts! },
  get riderVersions()  { return g._mockRiderVersions! },
  get gmailConnection(){ return g._mockGmailConnection! },
  get journalEntries() { return g._mockJournalEntries! },
  get journalMedia()   { return g._mockJournalMedia! },
  get curatedLists()   { return g._mockCuratedLists! },
  get listItems()      { return g._mockCuratedListItems! },
  get listFollows()    { return g._mockListFollows! },
  get feedSources()    { return g._mockFeedSources! },
  get chronicles()     { return g._mockChronicles! },
  get demandSignals()  { return g._mockDemandSignals! },
  get venues()         { return g._mockVenues! },
  get shows()          { return g._mockShows!.map(resolveHoldExpiry) },

  addArtist(a: MockArtist) { g._mockArtists!.push(a) },
  addEvent(e: MockEvent)   { g._mockEvents!.push(e) },
  addAgendaEntry(entry: MockAgendaEntry) { g._mockAgenda!.push(entry) },

  addVenue(v: MockVenue) { g._mockVenues!.push(v) },

  getVenueById(id: string): MockVenue | null {
    return g._mockVenues!.find((v) => v.id === id) ?? null
  },

  updateVenue(id: string, patch: Partial<MockVenue>): MockVenue | null {
    const idx = g._mockVenues!.findIndex((v) => v.id === id)
    if (idx === -1) return null
    g._mockVenues![idx] = { ...g._mockVenues![idx], ...patch }
    return g._mockVenues![idx]
  },

  getVenueProfile(venueId: string, promoterId: string): MockVenueProfile | null {
    return g._mockVenueProfiles!.find((p) => p.venueId === venueId && p.promoterId === promoterId) ?? null
  },

  setVenueProfile(profile: MockVenueProfile): MockVenueProfile {
    const idx = g._mockVenueProfiles!.findIndex(
      (p) => p.venueId === profile.venueId && p.promoterId === profile.promoterId,
    )
    if (idx === -1) g._mockVenueProfiles!.push(profile)
    else g._mockVenueProfiles![idx] = profile
    return profile
  },

  addShow(s: MockShow) { g._mockShows!.push(s) },

  getShowById(id: string): MockShow | null {
    const show = g._mockShows!.find((s) => s.id === id) ?? null
    return show ? resolveHoldExpiry(show) : null
  },

  updateShow(id: string, patch: Partial<MockShow>): MockShow | null {
    const idx = g._mockShows!.findIndex((s) => s.id === id)
    if (idx === -1) return null
    g._mockShows![idx] = { ...g._mockShows![idx], ...patch }
    return g._mockShows![idx]
  },

  addShowTimelineEntry(id: string, entry: MockShowLogEntry): MockShow | null {
    const show = g._mockShows!.find((s) => s.id === id)
    if (!show) return null
    show.timeline.push(entry)
    return show
  },

  updateAgendaEntry(id: string, patch: Partial<MockAgendaEntry>): MockAgendaEntry | null {
    const idx = g._mockAgenda!.findIndex((e) => e.id === id)
    if (idx === -1) return null
    g._mockAgenda![idx] = { ...g._mockAgenda![idx], ...patch, updatedAt: new Date().toISOString() }
    return g._mockAgenda![idx]
  },

  deleteAgendaEntry(id: string) {
    g._mockAgenda = g._mockAgenda!.filter((e) => e.id !== id)
  },

  updateEvent(id: string, patch: Partial<MockEvent>) {
    const idx = g._mockEvents!.findIndex((e) => e.id === id)
    if (idx !== -1) g._mockEvents![idx] = { ...g._mockEvents![idx], ...patch }
    return g._mockEvents![idx] ?? null
  },

  getReviewsByEvent(eventId: string, currentUserId: string | null): MockReview[] {
    return g._mockReviews!
      .filter((r) => r.eventId === eventId)
      .map((r) => ({
        ...r,
        likedByCurrentUser: currentUserId ? r.likedBy.has(currentUserId) : false,
        likeCount: r.likedBy.size + r.likeCount,
      }))
  },

  addLike(reviewId: string, userId: string): MockReview | null {
    const r = g._mockReviews!.find((r) => r.reviewId === reviewId)
    if (!r) return null
    r.likedBy.add(userId)
    return { ...r, likedByCurrentUser: true, likeCount: r.likedBy.size + r.likeCount }
  },

  removeLike(reviewId: string, userId: string): MockReview | null {
    const r = g._mockReviews!.find((r) => r.reviewId === reviewId)
    if (!r) return null
    r.likedBy.delete(userId)
    return { ...r, likedByCurrentUser: false, likeCount: r.likedBy.size + r.likeCount }
  },

  // ── Setlists colaborativos ──────────────────────────────────────────────────

  getSetlistStatus(eventId: string): "DRAFT" | "CONFIRMED" {
    return g._mockSetlistStatuses![eventId] ?? "DRAFT"
  },

  proposeSong(
    eventId: string,
    userId: string,
    payload: { artist: string; track: string; spotifyTrackId: string | null }
  ): MockSetlistSong {
    const song: MockSetlistSong = {
      songId: randomUUID(),
      eventId,
      artist: payload.artist,
      track: payload.track,
      spotifyTrackId: payload.spotifyTrackId,
      proposedBy: userId,
      upvotedBy: new Set(),
    }
    g._mockSetlistSongs!.push(song)
    return song
  },

  upvoteSong(eventId: string, songId: string, userId: string): "OK" | "NOT_FOUND" | "ALREADY_VOTED" {
    const song = g._mockSetlistSongs!.find((s) => s.eventId === eventId && s.songId === songId)
    if (!song) return "NOT_FOUND"
    if (song.upvotedBy.has(userId)) return "ALREADY_VOTED"
    song.upvotedBy.add(userId)
    return "OK"
  },

  confirmSetlist(eventId: string) {
    g._mockSetlistStatuses![eventId] = "CONFIRMED"
  },

  // ── Emails ────────────────────────────────────────────────────────────────

  getEmailById(id: string, promoterId: string): MockEmail | null {
    return g._mockEmails!.find((e) => e.id === id && e.promoterId === promoterId) ?? null
  },

  linkEmail(emailId: string, eventId: string): MockEmail | null {
    const idx = g._mockEmails!.findIndex((e) => e.id === emailId)
    if (idx === -1) return null
    g._mockEmails![idx] = { ...g._mockEmails![idx], eventId }
    return g._mockEmails![idx]
  },

  // ── Drafts ────────────────────────────────────────────────────────────────

  getDraftById(id: string, promoterId: string): MockDraft | null {
    return g._mockDrafts!.find((d) => d.id === id && d.promoterId === promoterId) ?? null
  },

  updateDraft(id: string, patch: Partial<MockDraft>): MockDraft | null {
    const idx = g._mockDrafts!.findIndex((d) => d.id === id)
    if (idx === -1) return null
    g._mockDrafts![idx] = { ...g._mockDrafts![idx], ...patch }
    return g._mockDrafts![idx]
  },

  deleteDraft(id: string) {
    g._mockDrafts = g._mockDrafts!.filter((d) => d.id !== id)
  },

  // ── Rider versions ────────────────────────────────────────────────────────

  addRiderVersion(v: MockRiderVersion) { g._mockRiderVersions!.push(v) },

  setGmailConnection(state: MockGmailConnection) {
    g._mockGmailConnection = state
  },

  // ── Journal ───────────────────────────────────────────────────────────────

  addJournalEntry(e: MockJournalEntry) { g._mockJournalEntries!.push(e) },

  getJournalEntryById(id: string, userId: string): MockJournalEntry | null {
    const entry = g._mockJournalEntries!.find((e) => e.entryId === id)
    if (!entry) return null
    if (entry.userId !== userId && entry.visibility !== "PUBLIC") return null
    return entry
  },

  updateJournalEntry(id: string, userId: string, patch: Partial<MockJournalEntry>): MockJournalEntry | null {
    const idx = g._mockJournalEntries!.findIndex((e) => e.entryId === id && e.userId === userId)
    if (idx === -1) return null
    g._mockJournalEntries![idx] = { ...g._mockJournalEntries![idx], ...patch, updatedAt: new Date().toISOString() }
    return g._mockJournalEntries![idx]
  },

  deleteJournalEntry(id: string, userId: string): boolean {
    const before = g._mockJournalEntries!.length
    g._mockJournalEntries = g._mockJournalEntries!.filter((e) => !(e.entryId === id && e.userId === userId))
    return g._mockJournalEntries.length < before
  },

  listJournalEntriesByUser(
    userId: string,
    filters: { artistId?: string | null; genre?: string | null; dateFrom?: string | null; dateTo?: string | null },
    page: number,
    size: number
  ): { content: MockJournalEntry[]; totalElements: number; totalPages: number } {
    let results = g._mockJournalEntries!.filter((e) => e.userId === userId)
    if (filters.artistId) results = results.filter((e) => e.artistId === filters.artistId)
    if (filters.genre) results = results.filter((e) => e.genre === filters.genre)
    if (filters.dateFrom) results = results.filter((e) => e.date >= filters.dateFrom!)
    if (filters.dateTo) results = results.filter((e) => e.date <= filters.dateTo!)
    results = [...results].sort((a, b) => b.date.localeCompare(a.date))

    const totalElements = results.length
    const totalPages = Math.max(1, Math.ceil(totalElements / size))
    const content = results.slice(page * size, page * size + size)
    return { content, totalElements, totalPages }
  },

  addJournalMedia(m: MockJournalMedia) { g._mockJournalMedia!.push(m) },

  countMediaByType(entryId: string, type: JournalMediaType): number {
    return g._mockJournalMedia!.filter((m) => m.entryId === entryId && m.mediaType === type).length
  },

  deleteJournalMedia(entryId: string, mediaId: string, userId: string): boolean {
    const entry = g._mockJournalEntries!.find((e) => e.entryId === entryId && e.userId === userId)
    if (!entry) return false
    const before = g._mockJournalMedia!.length
    g._mockJournalMedia = g._mockJournalMedia!.filter((m) => !(m.mediaId === mediaId && m.entryId === entryId))
    return g._mockJournalMedia.length < before
  },

  getMediaForEntry(entryId: string): MockJournalMedia[] {
    return g._mockJournalMedia!.filter((m) => m.entryId === entryId).sort((a, b) => a.displayOrder - b.displayOrder)
  },

  bulkCreateJournalEntries(
    userId: string,
    requests: Array<{
      artistName?: string | null
      artistId?: string | null
      date: string
      datePrecision: DatePrecision
      venueName?: string | null
      city?: string | null
      eventId?: string | null
      notes?: string | null
      criteria?: MockJournalCriterion[]
      genre?: string | null
      visibility?: JournalVisibility
    }>
  ): { created: MockJournalEntry[]; failures: { index: number; reason: string }[] } {
    const created: MockJournalEntry[] = []
    const failures: { index: number; reason: string }[] = []

    requests.forEach((req, index) => {
      if (!req.artistName && !req.artistId) {
        failures.push({ index, reason: "At least one of artistName or artistId is required" })
        return
      }
      if (!req.date || !req.datePrecision) {
        failures.push({ index, reason: "date and datePrecision are required" })
        return
      }
      const now = new Date().toISOString()
      const entry: MockJournalEntry = {
        entryId: randomUUID(),
        userId,
        artistName: req.artistName ?? null,
        artistId: req.artistId ?? null,
        date: req.date,
        datePrecision: req.datePrecision,
        venueName: req.venueName ?? null,
        city: req.city ?? null,
        eventId: req.eventId ?? null,
        notes: req.notes ?? null,
        criteria: req.criteria ?? [],
        genre: req.genre ?? null,
        visibility: req.visibility ?? "PRIVATE",
        source: "BULK_IMPORT",
        createdAt: now,
        updatedAt: now,
      }
      g._mockJournalEntries!.push(entry)
      created.push(entry)
    })

    return { created, failures }
  },

  // ── Curated Lists ─────────────────────────────────────────────────────────

  addCuratedList(l: MockCuratedList) { g._mockCuratedLists!.push(l) },

  getCuratedListById(id: string): MockCuratedList | null {
    return g._mockCuratedLists!.find((l) => l.listId === id) ?? null
  },

  updateCuratedList(id: string, ownerId: string, patch: Partial<MockCuratedList>): MockCuratedList | null {
    const idx = g._mockCuratedLists!.findIndex((l) => l.listId === id && l.ownerId === ownerId)
    if (idx === -1) return null
    g._mockCuratedLists![idx] = { ...g._mockCuratedLists![idx], ...patch, updatedAt: new Date().toISOString() }
    return g._mockCuratedLists![idx]
  },

  deleteCuratedList(id: string, ownerId: string): boolean {
    const before = g._mockCuratedLists!.length
    g._mockCuratedLists = g._mockCuratedLists!.filter((l) => !(l.listId === id && l.ownerId === ownerId))
    g._mockCuratedListItems = g._mockCuratedListItems!.filter((i) => i.listId !== id)
    g._mockListFollows = g._mockListFollows!.filter((f) => f.listId !== id)
    return g._mockCuratedLists.length < before
  },

  listMyLists(ownerId: string, page: number, size: number) {
    const results = g._mockCuratedLists!.filter((l) => l.ownerId === ownerId)
    const totalElements = results.length
    const totalPages = Math.max(1, Math.ceil(totalElements / size))
    const content = results.slice(page * size, page * size + size)
    return { content, totalElements, totalPages }
  },

  listDiscoverLists(excludeOwnerId: string, page: number, size: number) {
    const results = g._mockCuratedLists!.filter((l) => l.visibility === "PUBLIC" && l.ownerId !== excludeOwnerId)
    const totalElements = results.length
    const totalPages = Math.max(1, Math.ceil(totalElements / size))
    const content = results.slice(page * size, page * size + size)
    return { content, totalElements, totalPages }
  },

  addListItem(
    listId: string,
    entryType: ListEntryType,
    entryId: string
  ): { item: MockCuratedListItem | null; error?: "DUPLICATE" | "NOT_FOUND" } {
    const exists = entryType === "JOURNAL_ENTRY"
      ? g._mockJournalEntries!.some((e) => e.entryId === entryId)
      : g._mockReviews!.some((r) => r.reviewId === entryId)
    if (!exists) return { item: null, error: "NOT_FOUND" }

    const duplicate = g._mockCuratedListItems!.some(
      (i) => i.listId === listId && i.entryType === entryType && i.entryId === entryId
    )
    if (duplicate) return { item: null, error: "DUPLICATE" }

    const position = g._mockCuratedListItems!.filter((i) => i.listId === listId).length
    const item: MockCuratedListItem = {
      itemId: randomUUID(),
      listId,
      entryType,
      entryId,
      position,
      addedAt: new Date().toISOString(),
    }
    g._mockCuratedListItems!.push(item)
    return { item }
  },

  removeListItem(listId: string, itemId: string): boolean {
    const before = g._mockCuratedListItems!.length
    g._mockCuratedListItems = g._mockCuratedListItems!.filter((i) => !(i.listId === listId && i.itemId === itemId))
    return g._mockCuratedListItems.length < before
  },

  reorderListItems(listId: string, itemIds: string[]): MockCuratedListItem[] | null {
    const current = g._mockCuratedListItems!.filter((i) => i.listId === listId)
    const currentIds = new Set(current.map((i) => i.itemId))
    if (itemIds.length !== current.length || !itemIds.every((id) => currentIds.has(id))) return null

    const others = g._mockCuratedListItems!.filter((i) => i.listId !== listId)
    const reordered = itemIds.map((id, position) => ({ ...current.find((i) => i.itemId === id)!, position }))
    g._mockCuratedListItems = [...others, ...reordered]
    return reordered.sort((a, b) => a.position - b.position)
  },

  getItemsForList(listId: string): MockCuratedListItem[] {
    return g._mockCuratedListItems!.filter((i) => i.listId === listId).sort((a, b) => a.position - b.position)
  },

  followList(listId: string, userId: string): { ok: boolean; error?: "FORBIDDEN" } {
    const list = g._mockCuratedLists!.find((l) => l.listId === listId)
    if (!list) return { ok: false, error: "FORBIDDEN" }
    if (list.visibility === "PRIVATE" && list.ownerId !== userId) return { ok: false, error: "FORBIDDEN" }

    const already = g._mockListFollows!.some((f) => f.listId === listId && f.userId === userId)
    if (!already) g._mockListFollows!.push({ listId, userId, followedAt: new Date().toISOString() })
    return { ok: true }
  },

  unfollowList(listId: string, userId: string) {
    g._mockListFollows = g._mockListFollows!.filter((f) => !(f.listId === listId && f.userId === userId))
  },

  getFollowers(listId: string, page: number, size: number) {
    const results = g._mockListFollows!.filter((f) => f.listId === listId).map((f) => f.userId)
    const totalElements = results.length
    const totalPages = Math.max(1, Math.ceil(totalElements / size))
    const content = results.slice(page * size, page * size + size)
    return { content, totalElements, totalPages }
  },

  getFollowingLists(userId: string, page: number, size: number) {
    const followedListIds = new Set(g._mockListFollows!.filter((f) => f.userId === userId).map((f) => f.listId))
    const results = g._mockCuratedLists!.filter((l) => followedListIds.has(l.listId))
    const totalElements = results.length
    const totalPages = Math.max(1, Math.ceil(totalElements / size))
    const content = results.slice(page * size, page * size + size)
    return { content, totalElements, totalPages }
  },

  // ── Tendencias: Feed Sources ─────────────────────────────────────────────

  createFeedSource(payload: {
    name: string
    feedUrl: string
    sourceUrl?: string | null
  }): { source: MockFeedSource | null; error?: "DUPLICATE" } {
    const duplicate = g._mockFeedSources!.some((s) => s.feedUrl === payload.feedUrl)
    if (duplicate) return { source: null, error: "DUPLICATE" }
    const source: MockFeedSource = {
      id: randomUUID(),
      name: payload.name,
      feedUrl: payload.feedUrl,
      sourceUrl: payload.sourceUrl ?? null,
      status: "PENDING_APPROVAL",
      requestedAt: new Date().toISOString(),
      reviewedAt: null,
      lastFetchedAt: null,
    }
    g._mockFeedSources!.push(source)
    return { source }
  },

  getFeedSourceById(id: string): MockFeedSource | null {
    return g._mockFeedSources!.find((s) => s.id === id) ?? null
  },

  reviewFeedSource(
    id: string,
    nextStatus: "APPROVED" | "REJECTED"
  ): { source: MockFeedSource | null; error?: "NOT_FOUND" | "INVALID_TRANSITION" } {
    const idx = g._mockFeedSources!.findIndex((s) => s.id === id)
    if (idx === -1) return { source: null, error: "NOT_FOUND" }
    const current = g._mockFeedSources![idx]
    if (current.status !== "PENDING_APPROVAL") return { source: null, error: "INVALID_TRANSITION" }
    g._mockFeedSources![idx] = { ...current, status: nextStatus, reviewedAt: new Date().toISOString() }
    return { source: g._mockFeedSources![idx] }
  },

  // ── Tendencias: Chronicles ────────────────────────────────────────────────

  listChronicles(page: number, size: number) {
    const approvedIds = new Set(g._mockFeedSources!.filter((s) => s.status === "APPROVED").map((s) => s.id))
    const results = g._mockChronicles!
      .filter((c) => !c.hidden && approvedIds.has(c.feedSourceId))
      .sort((a, b) => b.originalPublishedAt.localeCompare(a.originalPublishedAt))
    const totalElements = results.length
    const totalPages = Math.max(1, Math.ceil(totalElements / size))
    const content = results.slice(page * size, page * size + size)
    return { content, totalElements, totalPages }
  },

  hideChronicle(id: string): boolean {
    const idx = g._mockChronicles!.findIndex((c) => c.id === id)
    if (idx === -1) return false
    g._mockChronicles![idx] = { ...g._mockChronicles![idx], hidden: true }
    return true
  },

  // ── Tendencias: Community stats ──────────────────────────────────────────
  // Aproximación local para desarrollo: no hay un modelo de "tickets"
  // independiente, así que las reviews se usan como proxy de asistencia.

  mostReviewedArtists(from: string | null, to: string | null, limit: number) {
    const eventsById = new Map(g._mockEvents!.map((e) => [e.id, e]))
    const counts = new Map<string, { artistName: string; count: number }>()
    for (const r of g._mockReviews!) {
      if (from && r.createdAt < from) continue
      if (to && r.createdAt > to) continue
      const event = eventsById.get(r.eventId)
      const artistId = event ? primaryArtistId(event) : null
      if (!artistId) continue
      const entry = counts.get(artistId) ?? { artistName: primaryArtistName(event!) ?? "Desconocido", count: 0 }
      entry.count += 1
      counts.set(artistId, entry)
    }
    return [...counts.entries()]
      .map(([artistId, v]) => ({ artistId, artistName: v.artistName, reviewCount: v.count }))
      .sort((a, b) => b.reviewCount - a.reviewCount)
      .slice(0, limit)
  },

  topRatedArtists(minReviews: number, limit: number) {
    const eventsById = new Map(g._mockEvents!.map((e) => [e.id, e]))
    const agg = new Map<string, { artistName: string; sum: number; count: number }>()
    for (const r of g._mockReviews!) {
      const event = eventsById.get(r.eventId)
      const artistId = event ? primaryArtistId(event) : null
      if (!artistId) continue
      const entry = agg.get(artistId) ?? { artistName: primaryArtistName(event!) ?? "Desconocido", sum: 0, count: 0 }
      entry.sum += r.overallRating
      entry.count += 1
      agg.set(artistId, entry)
    }
    return [...agg.entries()]
      .filter(([, v]) => v.count >= minReviews)
      .map(([artistId, v]) => ({
        artistId,
        artistName: v.artistName,
        avgRating: Math.round((v.sum / v.count) * 10) / 10,
        reviewCount: v.count,
      }))
      .sort((a, b) => b.avgRating - a.avgRating)
      .slice(0, limit)
  },

  mostVisitedVenues(from: string | null, to: string | null, limit: number) {
    const eventsById = new Map(g._mockEvents!.map((e) => [e.id, e]))
    const agg = new Map<string, { attendeeCount: number; eventIds: Set<string> }>()
    for (const r of g._mockReviews!) {
      if (from && r.createdAt < from) continue
      if (to && r.createdAt > to) continue
      const event = eventsById.get(r.eventId)
      if (!event?.venue) continue
      const entry = agg.get(event.venue) ?? { attendeeCount: 0, eventIds: new Set<string>() }
      entry.attendeeCount += 1
      entry.eventIds.add(event.id)
      agg.set(event.venue, entry)
    }
    return [...agg.entries()]
      .map(([venueName, v]) => ({ venueName, attendeeCount: v.attendeeCount, eventCount: v.eventIds.size }))
      .sort((a, b) => b.attendeeCount - a.attendeeCount)
      .slice(0, limit)
  },

  trendingGenres(
    currentFrom: string,
    currentTo: string,
    previousFrom: string,
    previousTo: string,
    limit: number
  ) {
    const countByWindow = (from: string, to: string) => {
      const counts = new Map<string, number>()
      for (const e of g._mockEvents!) {
        if (e.eventDate < from || e.eventDate > to) continue
        for (const genre of e.genres) counts.set(genre, (counts.get(genre) ?? 0) + 1)
      }
      return counts
    }
    const current = countByWindow(currentFrom, currentTo)
    const previous = countByWindow(previousFrom, previousTo)
    const genres = new Set([...current.keys(), ...previous.keys()])
    return [...genres]
      .map((genre) => {
        const currentCount = current.get(genre) ?? 0
        const previousCount = previous.get(genre) ?? 0
        const growthPercent = previousCount === 0
          ? (currentCount > 0 ? 100 : 0)
          : Math.round(((currentCount - previousCount) / previousCount) * 1000) / 10
        return { genre, currentCount, previousCount, growthPercent }
      })
      .sort((a, b) => b.growthPercent - a.growthPercent)
      .slice(0, limit)
  },

  mostDiscussedEvents(from: string | null, to: string | null, limit: number) {
    const eventsById = new Map(g._mockEvents!.map((e) => [e.id, e]))
    const counts = new Map<string, number>()
    for (const r of g._mockReviews!) {
      if (from && r.createdAt < from) continue
      if (to && r.createdAt > to) continue
      counts.set(r.eventId, (counts.get(r.eventId) ?? 0) + 1)
    }
    return [...counts.entries()]
      .map(([eventId, reviewCount]) => ({
        eventId,
        eventTitle: eventsById.get(eventId)?.title ?? "Evento desconocido",
        reviewCount,
      }))
      .sort((a, b) => b.reviewCount - a.reviewCount)
      .slice(0, limit)
  },

  highestSellThroughEvents(from: string | null, to: string | null, limit: number) {
    return g._mockEvents!
      .filter((e) => e.totalCapacity > 0 && (!from || e.eventDate >= from) && (!to || e.eventDate <= to))
      .map((e) => ({
        eventId: e.id,
        eventTitle: e.title,
        sellThroughPercent: Math.round(((e.totalCapacity - e.availableCapacity) / e.totalCapacity) * 1000) / 10,
      }))
      .sort((a, b) => b.sellThroughPercent - a.sellThroughPercent)
      .slice(0, limit)
  },

  // ── Discovery ─────────────────────────────────────────────────────────────

  discoveryReviewCount(artistId: string): number {
    const eventIds = new Set(g._mockEvents!.filter((e) => primaryArtistId(e) === artistId).map((e) => e.id))
    return g._mockReviews!.filter((r) => eventIds.has(r.eventId)).length
  },

  discoveryUpcomingEvent(artistId: string): MockEvent | null {
    const now = new Date().toISOString()
    const upcoming = g._mockEvents!
      .filter((e) => primaryArtistId(e) === artistId && e.eventDate > now)
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
    return upcoming[0] ?? null
  },

  discoverySummary(artist: MockArtist) {
    const upcoming = this.discoveryUpcomingEvent(artist.id)
    return {
      artistId: artist.id,
      name: artist.name,
      origin: artist.origin,
      genres: artist.genres,
      imageAssetId: artist.imageUrl,
      sizeTier: artist.sizeTier,
      spotifyPopularity: artist.spotifyPopularity,
      greskScore: artist.greskScore,
      avgRating: artist.avgRating,
      greskReviewCount: this.discoveryReviewCount(artist.id),
      greskDemandCount: artist.greskDemandCount,
      hasUpcomingEvents: upcoming !== null,
      nextEventDate: upcoming?.eventDate ?? null,
      nextEventCity: upcoming?.city ?? null,
    }
  },

  discoveryArtists(filters: {
    sizeTiers: string[]
    city: string | null
    country: string | null
    genres: string[]
    excludeGenres: string[]
    liveFilter: string | null
    myCity: string | null
    onlyWithReviews: boolean
    onlyWithDemandInMyCity: boolean
    onlyNewOnPlatform: boolean
    onlyWithMusicBrainz: boolean
    sort: string
    page: number
    size: number
  }) {
    const now = Date.now()
    const thirtyDaysAgo = new Date(now - 30 * 24 * 3600000).toISOString()
    const weekAhead = new Date(now + 7 * 24 * 3600000).toISOString()
    const monthAhead = new Date(now + 30 * 24 * 3600000).toISOString()

    let results = g._mockArtists!.slice()

    if (filters.sizeTiers.length > 0) {
      results = results.filter((a) => filters.sizeTiers.includes(a.sizeTier))
    }
    if (filters.city) {
      const needle = filters.city.toLowerCase()
      results = results.filter((a) => a.origin.toLowerCase().includes(needle))
    }
    if (filters.country) {
      const needle = filters.country.toLowerCase()
      results = results.filter((a) => a.origin.toLowerCase().includes(needle))
    }
    if (filters.genres.length > 0) {
      results = results.filter((a) => a.genres.some((g2) => filters.genres.includes(g2)))
    }
    if (filters.excludeGenres.length > 0) {
      results = results.filter((a) => !a.genres.some((g2) => filters.excludeGenres.includes(g2)))
    }
    if (filters.onlyWithReviews) {
      results = results.filter((a) => this.discoveryReviewCount(a.id) > 0)
    }
    if (filters.onlyNewOnPlatform) {
      results = results.filter((a) => a.createdAt >= thirtyDaysAgo)
    }
    if (filters.onlyWithMusicBrainz) {
      results = results.filter((a) => a.sizeTier !== "NO_SPOTIFY")
    }
    if (filters.liveFilter && filters.liveFilter !== "EVER") {
      results = results.filter((a) => {
        const upcoming = this.discoveryUpcomingEvent(a.id)
        if (!upcoming) return false
        if (filters.liveFilter === "THIS_WEEK") return upcoming.eventDate <= weekAhead
        if (filters.liveFilter === "THIS_MONTH") return upcoming.eventDate <= monthAhead
        if (filters.liveFilter === "IN_MY_CITY" && filters.myCity) {
          return (upcoming.city ?? "").toLowerCase().includes(filters.myCity.toLowerCase())
        }
        return true
      })
    }
    if (filters.onlyWithDemandInMyCity && filters.myCity) {
      const needle = filters.myCity.toLowerCase()
      const artistIdsWithDemand = new Set(
        g._mockDemandSignals!.filter((d) => d.city.toLowerCase().includes(needle)).map((d) => d.artistId),
      )
      results = results.filter((a) => artistIdsWithDemand.has(a.id))
    }

    results.sort((a, b) => {
      if (filters.sort === "SMALLEST") {
        const order = ["NO_SPOTIFY", "MICRO", "SMALL", "EMERGING", "GROWING", "ESTABLISHED"]
        return order.indexOf(a.sizeTier) - order.indexOf(b.sizeTier)
      }
      if (filters.sort === "MOST_RECENT") return b.createdAt.localeCompare(a.createdAt)
      if (filters.sort === "EARLIEST_DISCOVERY") return a.createdAt.localeCompare(b.createdAt)
      return b.greskScore - a.greskScore
    })

    const totalElements = results.length
    const totalPages = Math.max(1, Math.ceil(totalElements / filters.size))
    const content = results
      .slice(filters.page * filters.size, filters.page * filters.size + filters.size)
      .map((a) => this.discoverySummary(a))
    return { content, totalElements, totalPages }
  },

  discoveryDetail(artistId: string) {
    const artist = g._mockArtists!.find((a) => a.id === artistId)
    if (!artist) return null
    const upcoming = this.discoveryUpcomingEvent(artistId)
    const now = new Date().toISOString()
    const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
    const pastEvents = g._mockEvents!
      .filter((e) => primaryArtistId(e) === artistId && e.eventDate <= now)
      .sort((a, b) => b.eventDate.localeCompare(a.eventDate))
      .slice(0, 20)
      .map((e) => {
        const rs = g._mockReviews!.filter((r) => r.eventId === e.id)
        return {
          eventId: e.id,
          title: e.title,
          eventDate: e.eventDate,
          city: e.city ?? "",
          venue: e.venue ?? "",
          avgOverallRating: rs.length ? avg(rs.map((r) => r.overallRating)) : null,
          reviewCount: rs.length,
        }
      })
    const artistEventIds = new Set(
      g._mockEvents!.filter((e) => primaryArtistId(e) === artistId).map((e) => e.id),
    )
    const rs = g._mockReviews!.filter((r) => artistEventIds.has(r.eventId))
    const ratingBreakdown = {
      reviewCount: rs.length,
      avgArtist: avg(rs.map((r) => r.artistRating)),
      avgSound: avg(rs.map((r) => r.soundRating)),
      avgAmbience: avg(rs.map((r) => r.ambienceRating)),
      avgVenue: avg(rs.map((r) => r.venueRating)),
      avgSetlist: avg(rs.map((r) => r.setlistRating)),
      avgOverall: avg(rs.map((r) => r.overallRating)),
    }
    return {
      artistId: artist.id,
      name: artist.name,
      origin: artist.origin,
      genres: artist.genres,
      imageAssetId: artist.imageUrl,
      bio: artist.bio,
      avgRating: artist.avgRating,
      spotifyUrl: artist.spotifyUrl,
      bandcampUrl: null,
      sizeTier: artist.sizeTier,
      spotifyPopularity: artist.spotifyPopularity,
      greskScore: artist.greskScore,
      greskReviewCount: this.discoveryReviewCount(artistId),
      greskDemandCount: artist.greskDemandCount,
      greskVerifiedAttendees: artist.greskVerifiedAttendees,
      knownByCount: this.discoveryReviewCount(artistId) + artist.greskDemandCount,
      nextEvent: upcoming
        ? {
            eventId: upcoming.id,
            title: upcoming.title,
            eventDate: upcoming.eventDate,
            city: upcoming.city ?? "",
            venue: upcoming.venue ?? "",
          }
        : null,
      ratingBreakdown,
      pastEvents,
    }
  },

  toggleDemand(artistId: string, userId: string, city: string): { active: boolean } {
    const idx = g._mockDemandSignals!.findIndex((d) => d.artistId === artistId && d.userId === userId)
    if (idx !== -1) {
      g._mockDemandSignals!.splice(idx, 1)
      return { active: false }
    }
    g._mockDemandSignals!.push({ artistId, userId, city })
    return { active: true }
  },

  artistConnections(artistId: string) {
    const eventsById = new Map(g._mockEvents!.map((e) => [e.id, e]))
    const reviewersOfArtist = new Set(
      g._mockReviews!
        .filter((r) => {
          const ev = eventsById.get(r.eventId)
          return ev && primaryArtistId(ev) === artistId && r.authorId
        })
        .map((r) => r.authorId as string),
    )
    if (reviewersOfArtist.size === 0) return []

    const overlapCounts = new Map<string, number>()
    for (const r of g._mockReviews!) {
      if (!r.authorId || !reviewersOfArtist.has(r.authorId)) continue
      const otherEvent = eventsById.get(r.eventId)
      const otherArtistId = otherEvent ? primaryArtistId(otherEvent) : null
      if (!otherArtistId || otherArtistId === artistId) continue
      overlapCounts.set(otherArtistId, (overlapCounts.get(otherArtistId) ?? 0) + 1)
    }

    const artistsById = new Map(g._mockArtists!.map((a) => [a.id, a]))
    return [...overlapCounts.entries()]
      .map(([otherArtistId, coReviewCount]) => {
        const a = artistsById.get(otherArtistId)
        if (!a) return null
        return { artistId: a.id, name: a.name, imageAssetId: a.imageUrl, coReviewCount }
      })
      .filter((x): x is { artistId: string; name: string; imageAssetId: string | null; coReviewCount: number } => x !== null)
      .sort((a, b) => b.coReviewCount - a.coReviewCount)
      .slice(0, 6)
  },

  beforeAnyone(page: number, size: number) {
    const results = g._mockArtists!.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const totalElements = results.length
    const totalPages = Math.max(1, Math.ceil(totalElements / size))
    const content = results.slice(page * size, page * size + size).map((a) => this.discoverySummary(a))
    return { content, totalElements, totalPages }
  },

  surpriseMe(userId: string) {
    const dna = getMockMusicDna(userId)
    const now = new Date().toISOString()
    const monthAhead = new Date(Date.now() + 30 * 24 * 3600000).toISOString()

    // No hay lista de "géneros habituales" explícita en el ADN musical mock,
    // así que se deriva de los géneros de los eventos que el usuario ha reseñado.
    const eventsById = new Map(g._mockEvents!.map((e) => [e.id, e]))
    const genreCounts = new Map<string, number>()
    for (const r of g._mockReviews!) {
      if (r.authorId !== userId) continue
      const ev = eventsById.get(r.eventId)
      const genre = ev ? primaryGenre(ev) : null
      if (genre) genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1)
    }
    const topGenres = new Set(
      [...genreCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g2]) => g2),
    )

    let candidates = g._mockArtists!.filter(
      (a) => (a.sizeTier === "MICRO" || a.sizeTier === "SMALL") && !a.genres.some((g2) => topGenres.has(g2)),
    )
    if (candidates.length === 0) {
      candidates = g._mockArtists!.filter((a) => a.sizeTier === "MICRO" || a.sizeTier === "SMALL")
    }
    if (!dna) {
      // Usuario sin ADN musical calculado: selección estable sin priorizar por proximidad de fecha/ciudad.
      const content = candidates.slice(0, 20).map((a) => this.discoverySummary(a))
      return { content, totalElements: candidates.length, totalPages: 1 }
    }

    const withUpcomingThisMonth = candidates.filter((a) => {
      const upcoming = this.discoveryUpcomingEvent(a.id)
      return upcoming !== null && upcoming.eventDate >= now && upcoming.eventDate <= monthAhead
    })
    const ordered = withUpcomingThisMonth.length > 0 ? withUpcomingThisMonth : candidates

    const content = ordered.slice(0, 20).map((a) => this.discoverySummary(a))
    return { content, totalElements: ordered.length, totalPages: 1 }
  },
}

// ── Music DNA ─────────────────────────────────────────────────────────────────
// mock-user-id (Javier C.) y mock-user-2-id (Ana R.) tienen ADN ESTABLISHED/
// EMERGING. mock-user-3-id (Diego F.) simula el caso INSUFFICIENT (1-2 eventos
// documentados: hay un ADN provisional, pero no se debe mostrar como fiable).
// Cualquier otro userId simula un usuario sin conciertos documentados aún (204).

export type MockDataSufficiency = "INSUFFICIENT" | "EMERGING" | "ESTABLISHED"

export interface MockMusicDna {
  userId:          string
  intensidad:      { score: number; label: string }
  diversidad:      { score: number; label: string }
  criticidad:      { score: number; label: string }
  localismo:       { score: number; label: string }
  antiguedad:      { score: number; label: string }
  autenticidad:    { score: number; label: string }
  summaryPhrase:   string
  calculatedAt:    string
  dataSufficiency: MockDataSufficiency
}

const MOCK_MUSIC_DNA: Record<string, MockMusicDna> = {
  "mock-user-id": {
    userId: "mock-user-id",
    intensidad:   { score: 8.4, label: "Asiduo" },
    diversidad:   { score: 6.1, label: "Explorador moderado" },
    criticidad:   { score: 7.8, label: "Selectivo" },
    localismo:    { score: 3.2, label: "Trotamundos" },
    antiguedad:   { score: 5.5, label: "Al día" },
    autenticidad: { score: 8.9, label: "Huella real" },
    summaryPhrase: "Asiduo · Selectivo · Huella real",
    calculatedAt: new Date(Date.now() - 2 * 24 * 3600000).toISOString(),
    dataSufficiency: "ESTABLISHED",
  },
  "mock-user-2-id": {
    userId: "mock-user-2-id",
    intensidad:   { score: 4.6, label: "Ocasional" },
    diversidad:   { score: 8.7, label: "Todoterreno" },
    criticidad:   { score: 5.0, label: "Equilibrada" },
    localismo:    { score: 7.4, label: "Raíces fuertes" },
    antiguedad:   { score: 5.5, label: "Al día" },
    autenticidad: { score: 6.3, label: "Selectiva" },
    summaryPhrase: "Todoterreno · Raíces fuertes · Al día",
    calculatedAt: new Date(Date.now() - 12 * 24 * 3600000).toISOString(),
    dataSufficiency: "EMERGING",
  },
  "mock-user-3-id": {
    userId: "mock-user-3-id",
    intensidad:   { score: 3.0, label: "Ocasional" },
    diversidad:   { score: 2.5, label: "Fiel a lo suyo" },
    criticidad:   { score: 4.0, label: "Observador" },
    localismo:    { score: 6.0, label: "De cercanía" },
    antiguedad:   { score: 5.0, label: "Al día" },
    autenticidad: { score: 5.5, label: "En construcción" },
    summaryPhrase: "En construcción · Al día · De cercanía",
    calculatedAt: new Date(Date.now() - 1 * 24 * 3600000).toISOString(),
    dataSufficiency: "INSUFFICIENT",
  },
}

export function getMockMusicDna(userId: string): MockMusicDna | null {
  return MOCK_MUSIC_DNA[userId] ?? null
}

/** Histórico simulado: parte del ADN actual y retrocede en el tiempo variando ligeramente cada puntuación. */
export function getMockMusicDnaHistory(userId: string, limit = 12): MockMusicDna[] {
  const current = MOCK_MUSIC_DNA[userId]
  if (!current) return []

  const clampedLimit = Math.min(Math.max(limit, 1), 52)
  const dimensionKeys = ["intensidad", "diversidad", "criticidad", "localismo", "antiguedad", "autenticidad"] as const

  const snapshots: MockMusicDna[] = []
  for (let i = 0; i < clampedLimit; i++) {
    // Variación pseudo-aleatoria pero determinista (misma semilla en cada llamada) que decae hacia atrás en el tiempo.
    const drift = (key: string, monthsAgo: number) => {
      const seed = Math.sin(userId.length * 13 + key.length * 7 + monthsAgo * 3.1)
      return seed * 1.5 * (1 - Math.exp(-monthsAgo / 6))
    }
    const snapshot: MockMusicDna = {
      ...current,
      calculatedAt: new Date(Date.now() - i * 30 * 24 * 3600000).toISOString(),
      dataSufficiency: i === 0 ? current.dataSufficiency : i < 3 ? "EMERGING" : "INSUFFICIENT",
    }
    for (const key of dimensionKeys) {
      const base = current[key].score
      const score = Math.min(10, Math.max(0, base - drift(key, i)))
      snapshot[key] = { ...current[key], score: Number(score.toFixed(1)) }
    }
    snapshots.push(snapshot)
    if (snapshot.dataSufficiency === "INSUFFICIENT") break // antes de eso no había ADN calculable
  }
  return snapshots
}

// ── Carta exportable/compartible ────────────────────────────────────────────

export interface MockMusicDnaCard {
  shareToken:   string
  userId:       string
  dnaVersion:   string   // calculatedAt del ADN con el que se generó — para reutilizar si no ha cambiado
  imageUrl:     string
  summaryPhrase: string
}

export interface MockMusicDnaCardShare {
  shareToken: string
  channel:    string
  sharedAt:   string
}

const CARD_IMAGES = [
  "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=80",
  "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80",
  "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&q=80",
]

/** Genera (o reutiliza si el ADN no ha cambiado) la carta compartible de un usuario. Null si dataSufficiency es INSUFFICIENT. */
export function generateMockMusicDnaCard(userId: string): MockMusicDnaCard | null {
  const dna = MOCK_MUSIC_DNA[userId]
  if (!dna || dna.dataSufficiency === "INSUFFICIENT") return null

  const cards = g._mockMusicDnaCards!
  const existing = cards.find((c) => c.userId === userId && c.dnaVersion === dna.calculatedAt)
  if (existing) return existing

  const card: MockMusicDnaCard = {
    shareToken: `card-${userId}-${Date.now().toString(36)}`,
    userId,
    dnaVersion: dna.calculatedAt,
    imageUrl: CARD_IMAGES[userId.length % CARD_IMAGES.length],
    summaryPhrase: dna.summaryPhrase,
  }
  cards.push(card)
  return card
}

export function getMockMusicDnaCardByToken(shareToken: string): { imageUrl: string; summaryPhrase: string } | null {
  const card = g._mockMusicDnaCards!.find((c) => c.shareToken === shareToken)
  if (!card) return null
  return { imageUrl: card.imageUrl, summaryPhrase: card.summaryPhrase }
}

export function recordMockMusicDnaCardShare(shareToken: string, channel: string): boolean {
  if (!g._mockMusicDnaCards!.some((c) => c.shareToken === shareToken)) return false
  g._mockMusicDnaCardShares!.push({ shareToken, channel, sharedAt: new Date().toISOString() })
  return true
}

// ── Insights B2B ─────────────────────────────────────────────────────────────

export type MockUpperDimensionKey = "INTENSIDAD" | "DIVERSIDAD" | "CRITICIDAD" | "LOCALISMO" | "ANTIGUEDAD" | "AUTENTICIDAD"

export interface MockEventMusicDnaInsights {
  sufficientData: boolean
  sampleSize: number
  averageScores: Partial<Record<MockUpperDimensionKey, number>>
}

/** Umbral fijo de 20 asistentes verificados — no configurable desde el frontend. */
const EVENT_INSIGHTS_SAMPLE_THRESHOLD = 20

const MOCK_EVENT_INSIGHTS_SAMPLE_SIZE: Record<string, number> = {
  "event-seed-1": 34,
  "event-seed-2": 61,
}

/** null = evento no encontrado. "FORBIDDEN" = el evento no pertenece a ese promotor. */
export function getMockEventMusicDnaInsights(
  eventId: string,
  promoterId: string,
): MockEventMusicDnaInsights | "FORBIDDEN" | null {
  const event = g._mockEvents!.find((e) => e.id === eventId)
  if (!event) return null
  if (event.promoterId !== promoterId) return "FORBIDDEN"

  const sampleSize = MOCK_EVENT_INSIGHTS_SAMPLE_SIZE[eventId] ?? 0
  if (sampleSize < EVENT_INSIGHTS_SAMPLE_THRESHOLD) {
    return { sufficientData: false, sampleSize, averageScores: {} }
  }
  return {
    sufficientData: true,
    sampleSize,
    averageScores: {
      INTENSIDAD: 6.8,
      DIVERSIDAD: 5.1,
      CRITICIDAD: 4.0,
      LOCALISMO: 3.2,
      ANTIGUEDAD: 7.5,
      AUTENTICIDAD: 8.9,
    },
  }
}
