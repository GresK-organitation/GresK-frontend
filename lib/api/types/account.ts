import type { UserRole } from "@/lib/auth-context"

export interface LoginResult {
  token: string
  expiresIn: number
  accountId: string
  role: UserRole
}

export interface RegisterUserPayload {
  email: string
  password: string
  name: string
  description: string
  city: string
  musicGenres: string[]
}

export interface RegisterUserResponse {
  accountId: string
}

export interface RegisterPromoterPayload {
  email: string
  password: string
  name: string
  street: string
  city: string
  country: string
  description?: string
  musicalGenres: string[]
  phone?: string
  website?: string
}

export interface RegisterPromoterResponse {
  accountId: string
}

// ── Administración de cuentas ───────────────────────────────────────────────

/** Fila de los listados de administración: igual para promotoras y para fans. */
export interface AdminAccount {
  id:        string
  email:     string
  name:      string
  city:      string
  status:    string   // "PENDING" | "ACTIVE" | "SUSPENDED" | "DELETED"
  createdAt: string
}

export interface AdminAccountFilters {
  status?: string
  city?:   string
  page?:   number
}
