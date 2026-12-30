export type DocumentKind = "contract" | "rider"

export interface ShareInfo {
  token: string | null
  expiresAt: string | null
  expired: boolean
  viewCount: number
  firstViewedAt: string | null
  lastViewedAt: string | null
}

export interface EmailPayload {
  to: string
  subject: string
  message: string
  attachPdf: boolean
  includeLink: boolean
  expiresInDays: number | null
}
