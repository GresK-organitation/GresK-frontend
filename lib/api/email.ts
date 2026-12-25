import { apiError, authedFetch, request } from "./client"
import { allPages } from "./page"
import type {
  ApproveDraftRequest,
  AttachmentKind,
  DraftDetailResponse,
  DraftReplyResponse,
  EditDraftRequest,
  EmailAttachment,
  EmailDetailResponse,
  EmailResponse,
  EventEmailSummary,
  GmailLabel,
  GmailStatus,
  LinkEmailRequest,
  Negotiation,
  RiderVersionResponse,
  ShowSuggestion,
  UpdateRiderRequest,
} from "./types/email"
import type { PageResponse } from "./types/page"

// ── Gmail OAuth ───────────────────────────────────────────────────────────────

export async function getGmailAuthUrl(): Promise<string> {
  const res = await authedFetch("/api/v1/email/gmail/connect")
  if (!res.ok) {
    throw await apiError(res, "Error al obtener URL de autorización")
  }
  const data = await res.json()
  return data.authorizationUrl
}

export async function disconnectGmail(): Promise<void> {
  await request("/api/v1/email/gmail/disconnect", "Error al desconectar Gmail", "DELETE")
}

export async function getGmailStatus(): Promise<GmailStatus> {
  return request<GmailStatus>("/api/v1/email/gmail/status", "Error al cargar el estado de Gmail")
}

/** Las etiquetas que la promotora ha creado en su Gmail. */
export function getGmailLabels(): Promise<GmailLabel[]> {
  return request<GmailLabel[]>("/api/v1/email/gmail/labels", "Error al cargar tus etiquetas de Gmail")
}

/** Solo se leen las conversaciones con esa etiqueta. */
export function chooseGmailLabel(labelId: string): Promise<GmailStatus> {
  return request<GmailStatus>("/api/v1/email/gmail/label", "Error al guardar la etiqueta", "PUT", { labelId })
}

/** Trae ya los últimos correos con la etiqueta elegida. Devuelve cuántos ha leído. */
export async function syncGmailNow(): Promise<number> {
  const result = await request<{ ingested: number }>("/api/v1/email/gmail/sync-now", "Error al leer los correos", "POST")
  return result.ingested
}

// ── Inbox ─────────────────────────────────────────────────────────────────────

export async function getPromoterEmails(): Promise<EmailResponse[]> {
  return allPages(async (page, size): Promise<PageResponse<EmailResponse>> => {
    return request<PageResponse<EmailResponse>>(`/api/v1/promoters/me/emails?page=${page}&size=${size}`, "Error al cargar emails")
  })
}

export async function getEmailDetail(emailId: string): Promise<EmailDetailResponse> {
  return request<EmailDetailResponse>(`/api/v1/promoters/me/emails/${emailId}`, "Error al cargar el email")
}

export async function linkEmailToEvent(emailId: string, eventId: string): Promise<EmailDetailResponse> {
  const res = await authedFetch(`/api/v1/promoters/me/emails/${emailId}/link`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventId } satisfies LinkEmailRequest),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al vincular email")
  }
  return res.json()
}

/** Vincula un email a una producción o lo marca como "general" (no pertenece a ninguna). */
export async function linkEmail(
  emailId: string,
  target: { showId: string } | { general: true },
): Promise<EmailDetailResponse> {
  return request<EmailDetailResponse>(`/api/v1/promoters/me/emails/${emailId}/link`, "Error al vincular email", "PATCH", target)
}

/** Quita el vínculo de un email y lo devuelve a la cola "Sin asignar". */
export async function unlinkEmail(emailId: string): Promise<EmailDetailResponse> {
  return request<EmailDetailResponse>(`/api/v1/promoters/me/emails/${emailId}/link`, "Error al desvincular email", "DELETE")
}

export async function getEmailAttachments(emailId: string): Promise<EmailAttachment[]> {
  return request<EmailAttachment[]>(`/api/v1/promoters/me/emails/${emailId}/attachments`, "Error al cargar los adjuntos")
}

/** Documentos (adjuntos de emails) de una producción. */
export async function getShowDocuments(showId: string): Promise<EmailAttachment[]> {
  return allPages(async (page, size): Promise<PageResponse<EmailAttachment>> => {
    return request<PageResponse<EmailAttachment>>(`/api/v1/promoters/me/shows/${showId}/documents?page=${page}&size=${size}`, "Error al cargar los documentos")
  })
}

/** Descarga un adjunto: el backend firma una URL temporal y el navegador baja el fichero directamente. */
export async function downloadAttachment(attachmentId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/promoters/me/attachments/${attachmentId}/download-url`)
  if (!res.ok) throw await apiError(res, "No se pudo preparar la descarga")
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
  if (!res.ok) throw await apiError(res, "No se pudo guardar la validación")
  return res.json()
}

/** Negociación del hilo de un email; null si aún no hay resumen. */
export async function getEmailNegotiation(emailId: string): Promise<Negotiation | null> {
  const res = await authedFetch(`/api/v1/promoters/me/emails/${emailId}/negotiation`)
  if (res.status === 204) return null
  if (!res.ok) throw await apiError(res, "Error al cargar la negociación")
  return res.json()
}

/** Regenera con IA el resumen de la negociación del hilo. */
export async function refreshEmailNegotiation(emailId: string): Promise<Negotiation> {
  return request<Negotiation>(`/api/v1/promoters/me/emails/${emailId}/negotiation/refresh`, "No se pudo generar el resumen", "POST")
}

/** Negociaciones de los hilos vinculados a una producción. */
export async function getShowNegotiations(showId: string): Promise<Negotiation[]> {
  return allPages(async (page, size): Promise<PageResponse<Negotiation>> => {
    return request<PageResponse<Negotiation>>(`/api/v1/promoters/me/shows/${showId}/negotiations?page=${page}&size=${size}`, "Error al cargar las negociaciones")
  })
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
    throw await apiError(res, "No se pudo enviar la respuesta")
  }
  return res.json()
}

/** Reintenta el procesado IA de un email FAILED / DEAD_LETTER. */
export async function reprocessEmail(emailId: string): Promise<EmailDetailResponse> {
  return request<EmailDetailResponse>(`/api/v1/promoters/me/emails/${emailId}/reprocess`, "No se pudo reintentar el procesado", "POST")
}

/** Conversación completa del email (recibidos y enviados), de más antiguo a más reciente. */
export async function getEmailThread(emailId: string): Promise<EmailDetailResponse[]> {
  return allPages(async (page, size): Promise<PageResponse<EmailDetailResponse>> => {
    return request<PageResponse<EmailDetailResponse>>(`/api/v1/promoters/me/emails/${emailId}/thread?page=${page}&size=${size}`, "Error al cargar la conversación")
  })
}

/** Producciones sugeridas para un email (solo sugiere; la promotora confirma). */
export async function getSuggestedShows(emailId: string): Promise<ShowSuggestion[]> {
  return request<ShowSuggestion[]>(`/api/v1/promoters/me/emails/${emailId}/suggested-shows`, "Error al cargar las sugerencias")
}

// ── Event emails ───────────────────────────────────────────────────────────────

export async function getEventEmails(
  eventId: string,
  page = 0,
  size = 20,
): Promise<PageResponse<EmailResponse>> {
  return request<PageResponse<EmailResponse>>(`/api/v1/promoters/me/events/${eventId}/emails?page=${page}&size=${size}`, "Error al cargar emails del evento")
}

export async function getEventEmailSummary(eventId: string): Promise<EventEmailSummary> {
  return request<EventEmailSummary>(`/api/v1/promoters/me/events/${eventId}/emails/summary`, "Error al cargar resumen de emails")
}

// ── Drafts ────────────────────────────────────────────────────────────────────

export async function getPendingDrafts(): Promise<DraftReplyResponse[]> {
  return allPages(async (page, size): Promise<PageResponse<DraftReplyResponse>> => {
    return request<PageResponse<DraftReplyResponse>>(`/api/v1/promoters/me/drafts?page=${page}&size=${size}`, "Error al cargar borradores")
  })
}

export async function getDraftDetail(draftId: string): Promise<DraftDetailResponse> {
  return request<DraftDetailResponse>(`/api/v1/promoters/me/drafts/${draftId}`, "Error al cargar el borrador")
}

export async function editDraft(draftId: string, body: string): Promise<DraftReplyResponse> {
  const res = await authedFetch(`/api/v1/promoters/me/drafts/${draftId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ body } satisfies EditDraftRequest),
  })
  if (!res.ok) {
    throw await apiError(res, "Error al editar el borrador")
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
    throw await apiError(res, "Error al aprobar el borrador")
  }
  return res.json()
}

export async function discardDraft(draftId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/promoters/me/drafts/${draftId}`, {
    method: "DELETE",
  })
  if (!res.ok && res.status !== 204) {
    throw await apiError(res, "Error al descartar el borrador")
  }
}

// ── Rider versions ────────────────────────────────────────────────────────────

export async function getLatestRider(eventId: string): Promise<RiderVersionResponse | null> {
  const res = await authedFetch(`/api/v1/promoters/me/events/${eventId}/rider`)
  if (res.status === 204) return null
  if (!res.ok) {
    throw await apiError(res, "Error al cargar el rider")
  }
  return res.json()
}

export async function getRiderVersions(eventId: string): Promise<RiderVersionResponse[]> {
  return allPages(async (page, size): Promise<PageResponse<RiderVersionResponse>> => {
    return request<PageResponse<RiderVersionResponse>>(`/api/v1/promoters/me/events/${eventId}/rider/versions?page=${page}&size=${size}`, "Error al cargar versiones del rider")
  })
}

/** Da por buena una versión que ha propuesto la IA: desde ahora es el rider del evento. */
export async function confirmRiderVersion(eventId: string, versionId: string): Promise<RiderVersionResponse> {
  return request<RiderVersionResponse>(`/api/v1/promoters/me/events/${eventId}/rider/versions/${versionId}/confirm`, "No se pudo confirmar el rider", "POST")
}

export async function getRiderVersionDiff(
  eventId: string,
  versionId: string,
): Promise<RiderVersionResponse> {
  return request<RiderVersionResponse>(`/api/v1/promoters/me/events/${eventId}/rider/versions/${versionId}/diff`, "Error al cargar el diff")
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
    throw await apiError(res, "Error al actualizar el rider")
  }
  return res.json()
}
