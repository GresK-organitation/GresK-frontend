import { authedFetch, ApiException } from "./client"

// ── Enums ────────────────────────────────────────────────────────────────────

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

export type DraftStatus = "PENDING_REVIEW" | "APPROVED" | "SENT" | "DISCARDED"

export type RiderVersionSource = "AI" | "MANUAL"

// ── Response types ────────────────────────────────────────────────────────────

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
  /** Motivo del último fallo de procesado IA (null si no hubo). */
  lastError: string | null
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
  diffFromPrev: Record<string, unknown> | null
  createdBy: RiderVersionSource
  notes: string | null
  createdAt: string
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

// ── Request types ─────────────────────────────────────────────────────────────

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

// ── Gmail OAuth ───────────────────────────────────────────────────────────────

export async function getGmailAuthUrl(): Promise<string> {
  const res = await authedFetch("/api/v1/email/gmail/connect")
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al obtener URL de autorización")
  }
  const data = await res.json()
  return data.authorizationUrl
}

export async function disconnectGmail(): Promise<void> {
  const res = await authedFetch("/api/v1/email/gmail/disconnect", { method: "DELETE" })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al desconectar Gmail")
  }
}

export async function getGmailStatus(): Promise<{ connected: boolean; gmailAddress: string | null }> {
  const res = await authedFetch("/api/v1/email/gmail/status")
  if (!res.ok) return { connected: false, gmailAddress: null }
  return res.json()
}

// ── Inbox ─────────────────────────────────────────────────────────────────────

export async function getPromoterEmails(): Promise<EmailResponse[]> {
  const res = await authedFetch("/api/v1/promoters/me/emails")
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar emails")
  }
  return res.json()
}

export async function getEmailDetail(emailId: string): Promise<EmailDetailResponse> {
  const res = await authedFetch(`/api/v1/promoters/me/emails/${emailId}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar el email")
  }
  return res.json()
}

export async function linkEmailToEvent(emailId: string, eventId: string): Promise<EmailDetailResponse> {
  const res = await authedFetch(`/api/v1/promoters/me/emails/${emailId}/link`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventId } satisfies LinkEmailRequest),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al vincular email")
  }
  return res.json()
}

/** Vincula un email a una producción o lo marca como "general" (no pertenece a ninguna). */
export async function linkEmail(
  emailId: string,
  target: { showId: string } | { general: true },
): Promise<EmailDetailResponse> {
  const res = await authedFetch(`/api/v1/promoters/me/emails/${emailId}/link`, {
    method: "PATCH",
    body: JSON.stringify(target),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al vincular email")
  }
  return res.json()
}

/** Quita el vínculo de un email y lo devuelve a la cola "Sin asignar". */
export async function unlinkEmail(emailId: string): Promise<EmailDetailResponse> {
  const res = await authedFetch(`/api/v1/promoters/me/emails/${emailId}/link`, { method: "DELETE" })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al desvincular email")
  }
  return res.json()
}

// ── Adjuntos ──────────────────────────────────────────────────────────────────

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

async function attachmentError(res: Response, fallback: string): Promise<ApiException> {
  const body = await res.json().catch(() => ({ error: "Error desconocido" }))
  return new ApiException(res.status, body.error ?? fallback)
}

export async function getEmailAttachments(emailId: string): Promise<EmailAttachment[]> {
  const res = await authedFetch(`/api/v1/promoters/me/emails/${emailId}/attachments`)
  if (!res.ok) throw await attachmentError(res, "Error al cargar los adjuntos")
  return res.json()
}

/** Documentos (adjuntos de emails) de una producción. */
export async function getShowDocuments(showId: string): Promise<EmailAttachment[]> {
  const res = await authedFetch(`/api/v1/promoters/me/shows/${showId}/documents`)
  if (!res.ok) throw await attachmentError(res, "Error al cargar los documentos")
  return res.json()
}

/** Descarga un adjunto: el backend firma una URL temporal y el navegador baja el fichero directamente. */
export async function downloadAttachment(attachmentId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/promoters/me/attachments/${attachmentId}/download-url`)
  if (!res.ok) throw await attachmentError(res, "No se pudo preparar la descarga")
  const { url } = (await res.json()) as { url: string }
  const link = document.createElement("a")
  link.href = url
  link.rel = "noopener"
  document.body.appendChild(link)
  link.click()
  link.remove()
}

/** Acepta (opcionalmente corrigiendo el tipo) o rechaza un adjunto. Aceptar exige email vinculado a una producción. */
export async function reviewAttachment(
  attachmentId: string,
  decision: { decision: "ACCEPT"; kind?: AttachmentKind } | { decision: "REJECT" },
): Promise<EmailAttachment> {
  const res = await authedFetch(`/api/v1/promoters/me/attachments/${attachmentId}/review`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(decision),
  })
  if (!res.ok) throw await attachmentError(res, "No se pudo guardar la validación")
  return res.json()
}

// ── Negociación por hilo ──────────────────────────────────────────────────────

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

/** Negociación del hilo de un email; null si aún no hay resumen. */
export async function getEmailNegotiation(emailId: string): Promise<Negotiation | null> {
  const res = await authedFetch(`/api/v1/promoters/me/emails/${emailId}/negotiation`)
  if (res.status === 204) return null
  if (!res.ok) throw await attachmentError(res, "Error al cargar la negociación")
  return res.json()
}

/** Regenera con IA el resumen de la negociación del hilo. */
export async function refreshEmailNegotiation(emailId: string): Promise<Negotiation> {
  const res = await authedFetch(`/api/v1/promoters/me/emails/${emailId}/negotiation/refresh`, { method: "POST" })
  if (!res.ok) throw await attachmentError(res, "No se pudo generar el resumen")
  return res.json()
}

/** Negociaciones de los hilos vinculados a una producción. */
export async function getShowNegotiations(showId: string): Promise<Negotiation[]> {
  const res = await authedFetch(`/api/v1/promoters/me/shows/${showId}/negotiations`)
  if (!res.ok) throw await attachmentError(res, "Error al cargar las negociaciones")
  return res.json()
}

/** Límites de lo que se adjunta a una respuesta; el backend los vuelve a comprobar y revisa el contenido. */
export const REPLY_MAX_FILES = 10
export const REPLY_MAX_TOTAL_BYTES = 20 * 1024 * 1024
export const REPLY_ALLOWED_EXTENSIONS = [
  "pdf", "doc", "docx", "odt", "rtf", "txt", "csv", "xls", "xlsx", "ods", "ppt", "pptx", "png", "jpg", "jpeg", "webp",
]

/** Responde desde el Gmail de la promotora, dentro del mismo hilo, con ficheros opcionales. Sin asunto se usa "Re: …". */
export async function replyToEmail(
  emailId: string,
  reply: { subject?: string; body: string },
  files: File[] = [],
): Promise<EmailDetailResponse> {
  const url = `/api/v1/promoters/me/emails/${emailId}/reply`
  let res: Response
  if (files.length === 0) {
    res = await authedFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reply),
    })
  } else {
    const form = new FormData()
    form.append("data", new Blob([JSON.stringify(reply)], { type: "application/json" }))
    files.forEach((f) => form.append("files", f, f.name))
    res = await authedFetch(url, { method: "POST", body: form })
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "No se pudo enviar la respuesta")
  }
  return res.json()
}

/** Reintenta el procesado IA de un email FAILED / DEAD_LETTER. */
export async function reprocessEmail(emailId: string): Promise<EmailDetailResponse> {
  const res = await authedFetch(`/api/v1/promoters/me/emails/${emailId}/reprocess`, { method: "POST" })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "No se pudo reintentar el procesado")
  }
  return res.json()
}

/** Conversación completa del email (recibidos y enviados), de más antiguo a más reciente. */
export async function getEmailThread(emailId: string): Promise<EmailDetailResponse[]> {
  const res = await authedFetch(`/api/v1/promoters/me/emails/${emailId}/thread`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar la conversación")
  }
  return res.json()
}

export interface ShowSuggestion {
  showId: string
  name: string
  score: number
  confidence: "ALTA" | "MEDIA"
  reasons: string[]
}

/** Producciones sugeridas para un email (solo sugiere; la promotora confirma). */
export async function getSuggestedShows(emailId: string): Promise<ShowSuggestion[]> {
  const res = await authedFetch(`/api/v1/promoters/me/emails/${emailId}/suggested-shows`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar las sugerencias")
  }
  return res.json()
}

// ── Event emails ───────────────────────────────────────────────────────────────

export async function getEventEmails(
  eventId: string,
  page = 0,
  size = 20,
): Promise<EmailResponse[]> {
  const res = await authedFetch(
    `/api/v1/promoters/me/events/${eventId}/emails?page=${page}&size=${size}`,
  )
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar emails del evento")
  }
  return res.json()
}

export async function getEventEmailSummary(eventId: string): Promise<EventEmailSummary> {
  const res = await authedFetch(`/api/v1/promoters/me/events/${eventId}/emails/summary`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar resumen de emails")
  }
  return res.json()
}

// ── Drafts ────────────────────────────────────────────────────────────────────

export async function getPendingDrafts(): Promise<DraftReplyResponse[]> {
  const res = await authedFetch("/api/v1/promoters/me/drafts")
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar borradores")
  }
  return res.json()
}

export async function getDraftDetail(draftId: string): Promise<DraftDetailResponse> {
  const res = await authedFetch(`/api/v1/promoters/me/drafts/${draftId}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar el borrador")
  }
  return res.json()
}

export async function editDraft(draftId: string, body: string): Promise<DraftReplyResponse> {
  const res = await authedFetch(`/api/v1/promoters/me/drafts/${draftId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ body } satisfies EditDraftRequest),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, data.error ?? "Error al editar el borrador")
  }
  return res.json()
}

export async function approveDraft(
  draftId: string,
  editedBody?: string,
): Promise<DraftReplyResponse> {
  const res = await authedFetch(`/api/v1/promoters/me/drafts/${draftId}/approve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ editedBody } satisfies ApproveDraftRequest),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, data.error ?? "Error al aprobar el borrador")
  }
  return res.json()
}

export async function discardDraft(draftId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/promoters/me/drafts/${draftId}`, {
    method: "DELETE",
  })
  if (!res.ok && res.status !== 204) {
    const data = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, data.error ?? "Error al descartar el borrador")
  }
}

// ── Rider versions ────────────────────────────────────────────────────────────

export async function getLatestRider(eventId: string): Promise<RiderVersionResponse | null> {
  const res = await authedFetch(`/api/v1/promoters/me/events/${eventId}/rider`)
  if (res.status === 204) return null
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar el rider")
  }
  return res.json()
}

export async function getRiderVersions(eventId: string): Promise<RiderVersionResponse[]> {
  const res = await authedFetch(`/api/v1/promoters/me/events/${eventId}/rider/versions`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar versiones del rider")
  }
  return res.json()
}

export async function getRiderVersionDiff(
  eventId: string,
  versionId: string,
): Promise<RiderVersionResponse> {
  const res = await authedFetch(
    `/api/v1/promoters/me/events/${eventId}/rider/versions/${versionId}/diff`,
  )
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al cargar el diff")
  }
  return res.json()
}

export async function updateRider(
  eventId: string,
  payload: UpdateRiderRequest,
): Promise<RiderVersionResponse> {
  const res = await authedFetch(`/api/v1/promoters/me/events/${eventId}/rider`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Error desconocido" }))
    throw new ApiException(res.status, body.error ?? "Error al actualizar el rider")
  }
  return res.json()
}
