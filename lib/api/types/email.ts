export type EmailClassification =
  | "RIDER"
  | "CACHE"
  | "HORARIO"
  | "CONTRATO"
  | "LOGISTICA"
  | "CONFIRMACION"
  | "CAMBIO"
  | "LIQUIDACION"
  | "FACTURA"
  | "CONTINUATION"
  | "OTRO"

export type ProcessingStatus =
  | "PENDING"
  | "PROCESSING"
  | "DONE"
  | "FAILED"
  | "DEAD_LETTER"

export type ProcessingError = "AI_UNAVAILABLE" | "AI_BAD_RESPONSE" | "AI_LIMIT_REACHED" | "UNEXPECTED"

export type DraftStatus = "PENDING_REVIEW" | "APPROVED" | "SENT" | "DISCARDED"

export type RiderVersionSource = "AI" | "MANUAL"

/** Estado de vínculo con una producción: pendiente de asignar, vinculado o "general" (sin producción). */
export type LinkStatus = "UNASSIGNED" | "LINKED" | "GENERAL"

/** Sentido del correo: recibido por la promotora o enviado por ella (desde la app o desde Gmail). */
export type EmailDirection = "INBOUND" | "OUTBOUND"

export interface EmailResponse {
  id: string
  eventId: string | null
  showId: string | null
  linkStatus: LinkStatus
  threadIdExternal: string
  fromAddress: string
  fromName: string | null
  subject: string
  /** null mientras el correo no se ha procesado (PENDING/PROCESSING/FAILED/DEAD_LETTER). */
  classification: EmailClassification | null
  classificationConfidence: number | null
  processingStatus: ProcessingStatus
  receivedAt: string
  processedAt: string | null
  direction: EmailDirection
}

export interface EmailDetailResponse extends EmailResponse {
  messageIdExternal: string
  toAddresses: string[]
  bodyText: string
  bodyHtml: string | null
  /** Por qué falló la última clasificación (null si no falló). */
  lastError: ProcessingError | null
}

export interface DraftReplyResponse {
  id: string
  emailId: string
  draftType: string
  subject: string
  body: string
  editedBody: string | null
  status: DraftStatus
  approvedAt: string | null
  sentAt: string | null
  createdAt: string
}

export interface DraftDetailResponse {
  draft: DraftReplyResponse
  originalEmail: EmailDetailResponse
}

export interface RiderVersionResponse {
  id: string
  eventId: string
  versionNumber: number
  sourceEmailId: string | null
  riderData: Record<string, unknown>
  diffFromPrev: RiderDiff | null
  createdBy: RiderVersionSource
  notes: string | null
  createdAt: string
  /** null si es una propuesta de la IA que la promotora todavía no ha dado por buena. */
  confirmedAt: string | null
}

export interface RiderDiff {
  added: string[]
  removed: string[]
  modified: { field: string; oldValue: string; newValue: string }[]
}

export interface EventEmailSummary {
  eventId: string
  eventName: string
  emailCount: number
  lastEmailAt: string | null
  pendingActions: number
  classificationCounts: Record<string, number>
  keyEntities: Record<string, string>
  riderVersion: number | null
  riderLastUpdated: string | null
  riderPendingItems: string[]
  pendingDrafts: number
}

export interface LinkEmailRequest {
  eventId: string
}

export interface EditDraftRequest {
  body: string
}

export interface ApproveDraftRequest {
  editedBody?: string
}

export interface UpdateRiderRequest {
  riderData: Record<string, unknown>
  notes?: string
}

export interface GmailLabel {
  id: string
  name: string
}

export interface GmailStatus {
  /** Si se puede leer y enviar ahora mismo. */
  connected: boolean
  gmailAddress: string | null
  /** EXPIRED: Google ha retirado el permiso y hay que volver a conectar. null si nunca se ha conectado. */
  status: "CONNECTED" | "ERROR" | "EXPIRED" | null
  lastError: "AUTHORIZATION_LOST" | "GMAIL_UNAVAILABLE" | "MESSAGES_PENDING" | "UNEXPECTED" | null
  lastSyncedAt: string | null
  /** La etiqueta de los correos que se leen. Mientras sea null no se lee ninguno. */
  label: GmailLabel | null
}

export type AttachmentKind = "CONTRATO" | "RIDER" | "LIQUIDACION" | "FACTURA" | "OTRO"

export type AttachmentReviewStatus = "PENDING_REVIEW" | "ACCEPTED" | "REJECTED" | "BLOCKED"

export interface EmailAttachment {
  id: string
  emailId: string
  filename: string
  mimeType: string
  sizeBytes: number
  /** Tipo propuesto por reglas; la promotora lo corrige al validar. */
  kind: AttachmentKind
  reviewStatus: AttachmentReviewStatus
  reviewedAt: string | null
  createdAt: string
  /** Motivo del bloqueo cuando reviewStatus = BLOCKED (formato no permitido, contenido falso, antivirus). */
  blockReason: string | null
  /** Solo al listar los documentos de una producción. */
  emailSubject: string | null
  sender: string | null
}

export type NegotiationStatus = "OPEN" | "AGREED" | "STALLED" | "UNKNOWN"

export interface NegotiationTerm {
  key: string
  label: string
  value: string
  /** PROPOSED (sobre la mesa) o AGREED (aceptado por ambas partes). */
  status: "PROPOSED" | "AGREED"
  proposedBy: "PROMOTORA" | "CONTRAPARTE" | null
  sourceEmailId: string | null
  updatedAt: string | null
}

export interface NegotiationChange {
  termKey: string
  label: string
  from: string | null
  to: string
  emailId: string | null
  at: string | null
  note: string | null
}

export interface Negotiation {
  threadId: string
  subject: string | null
  summary: string
  status: NegotiationStatus
  terms: NegotiationTerm[]
  changes: NegotiationChange[]
  openPoints: string[]
  messageCount: number
  /** Último email del hilo, para abrir la conversación. */
  lastEmailId: string | null
  lastEmailAt: string | null
  updatedAt: string
}

export interface ShowSuggestion {
  showId: string
  name: string
  score: number
  confidence: "ALTA" | "MEDIA"
  reasons: string[]
}
