"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Mail, Clock, CheckCircle2, AlertTriangle, XCircle, Loader2, Send, Trash2, Pencil, ChevronDown, ChevronUp, Tag, Link2, Package, GitBranch, RefreshCw } from "lucide-react"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialBackLink,
  PromoterPage,
  SkeletonBlock,
} from "@/components/ui/editorial"
import {
  getEmailDetail,
  editDraft,
  approveDraft,
  discardDraft,
  confirmRiderVersion,
  getRiderVersions,
  getPendingDrafts,
  getEmailThread,
  reprocessEmail,
} from "@/lib/api/email"
import type {
  EmailDetailResponse,
  DraftReplyResponse,
  RiderVersionResponse,
  EmailClassification,
  ProcessingStatus,
} from "@/lib/api/types/email"

import { EmailReplyComposer } from "@/components/promoter/email/email-reply-composer"
import { EmailAttachmentsCard } from "@/components/promoter/email/email-attachments-card"
import { EmailNegotiationSection } from "@/components/promoter/email/email-negotiation-section"
import { EmailThreadCard } from "@/components/promoter/email/email-thread-card"
import { EmailProductionLink } from "@/components/promoter/email/email-production-link"
import { errorMessage, toast } from "@/lib/toast"

// ── Meta maps ────────────────────────────────────────────────────────────────

const CLASSIFICATION_META: Record<EmailClassification, { label: string }> = {
  RIDER:        { label: "Rider técnico" },
  CACHE:        { label: "Caché / Honorarios" },
  HORARIO:      { label: "Horario / Prueba de sonido" },
  CONTRATO:     { label: "Contrato" },
  LOGISTICA:    { label: "Logística" },
  CONFIRMACION: { label: "Confirmación" },
  CAMBIO:       { label: "Cambio / Modificación" },
  LIQUIDACION:  { label: "Liquidación" },
  FACTURA:      { label: "Factura" },
  CONTINUATION: { label: "Continuación de hilo" },
  OTRO:         { label: "Otro" },
}

const STATUS_ICON: Record<ProcessingStatus, React.ReactNode> = {
  PENDING:     <Clock className="h-4 w-4 text-black/60" />,
  PROCESSING:  <Loader2 className="h-4 w-4 animate-spin text-black/60" />,
  DONE:        <CheckCircle2 className="h-4 w-4 text-black/60" />,
  FAILED:      <AlertTriangle className="h-4 w-4 text-[#c42e00]" />,
  DEAD_LETTER: <XCircle className="h-4 w-4 text-[#c42e00]" />,
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  })
}

// ── Page ─────────────────────────────────────────────────────────────────────

const PROCESSING_ERRORS: Record<NonNullable<EmailDetailResponse["lastError"]>, string> = {
  AI_UNAVAILABLE: "la IA no está disponible",
  AI_BAD_RESPONSE: "la IA ha dado una respuesta que no se entiende",
  AI_LIMIT_REACHED: "hoy ya se ha usado toda la IA disponible para tu cuenta. Mañana se clasifica solo",
  UNEXPECTED: "ha fallado algo por nuestra parte",
}

export default function EmailDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const [email, setEmail]           = useState<EmailDetailResponse | null>(null)
  const [draft, setDraft]           = useState<DraftReplyResponse | null>(null)
  const [thread, setThread]         = useState<EmailDetailResponse[]>([])
  const [reprocessing, setReprocessing] = useState(false)
  const [riderVersions, setRiderVersions] = useState<RiderVersionResponse[]>([])
  const [confirmingRider, setConfirmingRider] = useState(false)
  // La más reciente, aunque sea una propuesta de la IA sin confirmar
  const rider = riderVersions[0] ?? null
  const [loading, setLoading]       = useState(true)

  const [showBody, setShowBody]     = useState(true)
  const [editMode, setEditMode]     = useState(false)
  const [editedBody, setEditedBody] = useState("")
  const [saving, setSaving]         = useState(false)
  const [sending, setSending]       = useState(false)
  const [discarding, setDiscarding] = useState(false)
  const [showVersions, setShowVersions] = useState(false)
  const [actionMsg, setActionMsg]   = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const [emailData, allDrafts] = await Promise.all([
          getEmailDetail(id),
          getPendingDrafts(),
        ])
        setEmail(emailData)
        getEmailThread(id).then(setThread).catch(() => setThread([]))
        const relatedDraft = allDrafts.find((d) => d.emailId === id) ?? null
        setDraft(relatedDraft)
        if (relatedDraft) setEditedBody(relatedDraft.editedBody ?? relatedDraft.body)

        if (emailData.eventId) {
          setRiderVersions(await getRiderVersions(emailData.eventId))
        }
      } catch {
        router.push("/promoter/emails")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id, router])

  // Tras un reintento el email vuelve a la cola: se refresca hasta que termine de procesarse
  useEffect(() => {
    if (!email || (email.processingStatus !== "PENDING" && email.processingStatus !== "PROCESSING")) return
    let tries = 0
    const timer = setInterval(async () => {
      tries++
      try {
        const fresh = await getEmailDetail(id)
        setEmail(fresh)
        if (fresh.processingStatus !== "PENDING" && fresh.processingStatus !== "PROCESSING") {
          clearInterval(timer)
          const drafts = await getPendingDrafts()
          const related = drafts.find((d) => d.emailId === id) ?? null
          setDraft(related)
          if (related) setEditedBody(related.editedBody ?? related.body)
        }
      } catch { /* siguiente intento */ }
      if (tries >= 15) clearInterval(timer)
    }, 4000)
    return () => clearInterval(timer)
  }, [email, id])

  async function handleReprocess() {
    setReprocessing(true)
    try {
      setEmail(await reprocessEmail(id))
      toast.success("Reintentando el procesado IA…")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo reintentar el procesado."))
    } finally {
      setReprocessing(false)
    }
  }

  async function handleLinkChanged(updated: EmailDetailResponse) {
    setEmail(updated)
    getEmailThread(id).then(setThread).catch(() => {})
  }

  async function handleReplySent() {
    getEmailThread(id).then(setThread).catch(() => {})
  }

  async function handleConfirmRider(version: RiderVersionResponse) {
    setConfirmingRider(true)
    try {
      const confirmed = await confirmRiderVersion(version.eventId, version.id)
      setRiderVersions((all) => all.map((v) => (v.id === confirmed.id ? confirmed : v)))
      toast.success("Rider confirmado")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo confirmar el rider."))
    } finally {
      setConfirmingRider(false)
    }
  }

  async function handleSaveDraft() {
    if (!draft) return
    setSaving(true)
    try {
      const updated = await editDraft(draft.id, editedBody)
      setDraft(updated)
      setEditMode(false)
      setActionMsg("Borrador actualizado")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo guardar el borrador."))
    } finally {
      setSaving(false)
      setTimeout(() => setActionMsg(null), 2500)
    }
  }

  async function handleApprove() {
    if (!draft) return
    setSending(true)
    try {
      const updated = await approveDraft(draft.id, editMode ? editedBody : undefined)
      setDraft(updated)
      setEditMode(false)
      setActionMsg("Respuesta enviada correctamente")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo enviar la respuesta."))
    } finally {
      setSending(false)
      setTimeout(() => setActionMsg(null), 3000)
    }
  }

  async function handleDiscard() {
    if (!draft) return
    setDiscarding(true)
    try {
      await discardDraft(draft.id)
      setDraft((prev) => prev ? { ...prev, status: "DISCARDED" } : prev)
      setActionMsg("Borrador descartado")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo descartar el borrador."))
    } finally {
      setDiscarding(false)
      setTimeout(() => setActionMsg(null), 2500)
    }
  }

  if (loading) {
    return (
      <PromoterPage>
        <SkeletonBlock className="mb-4 h-48" />
        <SkeletonBlock className="h-48" />
      </PromoterPage>
    )
  }

  if (!email) return null

  const clsMeta = email.classification ? CLASSIFICATION_META[email.classification] : { label: "Sin clasificar" }
  const confidencePct = email.classificationConfidence != null ? Math.round(email.classificationConfidence * 100) : null
  const isDone = draft?.status === "SENT" || draft?.status === "DISCARDED"

  return (
    <PromoterPage>

          {/* Back */}
          <EditorialBackLink href="/promoter/emails" label="BANDEJA DE ENTRADA" />

          {/* Action feedback */}
          {actionMsg && (
            <div className="mb-4 flex items-center gap-2 border border-black bg-black px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {actionMsg}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Left: email + draft */}
            <div className="lg:col-span-2 space-y-4">

              {/* Producción vinculada / vincular */}
              <EmailProductionLink email={email} onChanged={handleLinkChanged} />

              {/* Email card */}
              <div className={`overflow-hidden ${EDITORIAL_CARD}`}>
                {/* Header */}
                <div className="px-6 pt-6 pb-4 border-b border-black/15">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex-1 min-w-0">
                      <h1 className="editorial-title mb-1 font-sans text-xl font-black uppercase leading-tight tracking-tight text-black">
                        {email.subject}
                      </h1>
                      <p className="text-sm font-medium text-black/60">
                        De: <span className="text-black">{email.fromName ?? email.fromAddress}</span>
                        {email.fromName && (
                          <span className="text-black/65"> &lt;{email.fromAddress}&gt;</span>
                        )}
                      </p>
                      <p className="font-mono text-[11px] text-black/65 mt-0.5">{formatDate(email.receivedAt)}</p>
                    </div>
                    <div className="shrink-0 flex items-center gap-2">
                      {STATUS_ICON[email.processingStatus]}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="border border-black/40 px-2.5 py-0.5 text-xs font-bold text-black/70">
                      {clsMeta.label}
                    </span>
                    {confidencePct != null && (
                      <span className="border border-black/30 px-2.5 py-0.5 text-xs font-bold text-black/65">
                        Confianza {confidencePct}%
                      </span>
                    )}
                    {email.linkStatus === "UNASSIGNED" && (
                      <span className="border border-[#FF3B00] bg-white px-2.5 py-0.5 text-xs font-bold text-[#c42e00]">
                        Sin producción
                      </span>
                    )}
                    {email.direction === "OUTBOUND" && (
                      <span className="border border-black bg-black px-2.5 py-0.5 text-xs font-bold text-white">
                        Enviado por ti
                      </span>
                    )}
                  </div>
                </div>

                {/* Body toggle */}
                <button
                  onClick={() => setShowBody((v) => !v)}
                  className="w-full flex items-center justify-between px-6 py-3 text-xs font-bold text-black/60 hover:bg-[#F4F1EA] transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    Contenido del email
                  </span>
                  {showBody ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>

                {showBody && (
                  <div className="px-6 pb-6">
                    <pre className="whitespace-pre-wrap text-sm font-medium text-black/70 leading-relaxed font-sans">
                      {email.bodyText}
                    </pre>
                  </div>
                )}
              </div>

              {/* Draft card */}
              {draft && (
                <div className={`border overflow-hidden ${
                  isDone ? "border-black/15 bg-[#F4F1EA]" : "border-black/30 bg-white"
                }`}>
                  <div className="px-6 pt-5 pb-4 border-b border-black/15">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Send className="h-4 w-4 text-black/60" />
                        <span className="text-sm font-bold text-black">Borrador de respuesta IA</span>
                      </div>
                      <span className={`px-2.5 py-0.5 text-[11px] font-bold ${
                        draft.status === "PENDING_REVIEW"
                          ? "bg-black text-white"
                          : draft.status === "SENT"
                          ? "bg-[#F4F1EA] text-black/60"
                          : "bg-[#F4F1EA] text-black/65"
                      }`}>
                        {draft.status === "PENDING_REVIEW" ? "Pendiente revisión"
                          : draft.status === "SENT" ? "Enviado"
                          : "Descartado"}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-black/65">Asunto: {draft.subject}</p>
                  </div>

                  <div className="px-6 py-5">
                    {editMode ? (
                      <textarea
                        aria-label="Respuesta"
                        value={editedBody}
                        onChange={(e) => setEditedBody(e.target.value)}
                        rows={10}
                        className="w-full border border-black/30 bg-[#F4F1EA] p-4 font-mono text-sm text-black outline-none focus:bg-white resize-none leading-relaxed"
                      />
                    ) : (
                      <pre className="whitespace-pre-wrap text-sm font-medium text-black/70 leading-relaxed font-sans">
                        {draft.editedBody ?? draft.body}
                      </pre>
                    )}
                  </div>

                  {!isDone && (
                    <div className="px-6 pb-5 flex flex-wrap items-center gap-2">
                      {editMode ? (
                        <>
                          <button
                            onClick={handleSaveDraft}
                            disabled={saving}
                            className={EDITORIAL_BTN_INVERSE}
                          >
                            {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Pencil className="h-3 w-3" />}
                            Guardar cambios
                          </button>
                          <button
                            onClick={() => { setEditMode(false); setEditedBody(draft.editedBody ?? draft.body) }}
                            className={EDITORIAL_BTN}
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={handleApprove}
                            disabled={sending}
                            className={EDITORIAL_BTN_INVERSE}
                          >
                            {sending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                            Enviar respuesta
                          </button>
                          <button
                            onClick={() => setEditMode(true)}
                            className={EDITORIAL_BTN}
                          >
                            <Pencil className="h-3 w-3" />
                            Editar
                          </button>
                          <button
                            onClick={handleDiscard}
                            disabled={discarding}
                            className="inline-flex items-center justify-center gap-2 border-2 border-[#FF3B00] bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00] transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
                          >
                            {discarding ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                            Descartar
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              <EmailNegotiationSection emailId={email.id} threadSize={thread.length} />

              <EmailAttachmentsCard emailId={email.id} linked={!!email.showId} />

              <EmailThreadCard thread={thread} currentId={email.id} />

              <EmailReplyComposer email={email} onSent={handleReplySent} />

              {!draft && email.processingStatus === "DONE" && email.direction === "INBOUND" && (
                <div className="border border-black/15 bg-[#F4F1EA] px-6 py-5 text-sm font-medium text-black/65">
                  No hay borrador de respuesta generado para este email.
                </div>
              )}

              {(email.processingStatus === "FAILED" || email.processingStatus === "DEAD_LETTER") && (
                <div className="border-2 border-[#FF3B00] bg-white px-6 py-5">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#c42e00]" />
                    <div>
                      <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">Error en el procesamiento IA</p>
                      <p className="mt-1 font-mono text-[11px] text-black/70">
                        {email.processingStatus === "DEAD_LETTER"
                          ? "Este email superó el límite de reintentos y no pudo ser procesado."
                          : "La IA no ha podido leerlo. Se reintentará solo."}
                      </p>
                      {email.lastError && (
                        <p className="mt-2 break-words font-mono text-[11px] text-black/65">Motivo: {PROCESSING_ERRORS[email.lastError]}</p>
                      )}
                      <button
                        onClick={handleReprocess}
                        disabled={reprocessing}
                        className={`${EDITORIAL_BTN} mt-3`}
                      >
                        {reprocessing ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                        Reintentar procesado
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right sidebar */}
            <div className="space-y-4">
              {/* Metadata */}
              <div className={`p-5 ${EDITORIAL_CARD}`}>
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 mb-4">Detalles</p>
                <dl className="space-y-3">
                  <div>
                    <dt className="text-xs font-bold text-black/65">Clasificación</dt>
                    <dd className="text-sm font-semibold text-black mt-0.5">{clsMeta.label}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold text-black/65">Confianza IA</dt>
                    <dd className="mt-1">
                      <div className="h-1.5 w-full bg-[#F4F1EA] overflow-hidden">
                        <div
                          className="h-full bg-black transition-all duration-700"
                          style={{ width: `${confidencePct ?? 0}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-black/60 mt-1 block">
                        {confidencePct != null ? `${confidencePct}%` : "—"}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold text-black/65">Recibido</dt>
                    <dd className="text-sm font-medium text-black mt-0.5">{formatDate(email.receivedAt)}</dd>
                  </div>
                  {email.processedAt && (
                    <div>
                      <dt className="text-xs font-bold text-black/65">Procesado</dt>
                      <dd className="text-sm font-medium text-black mt-0.5">{formatDate(email.processedAt)}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-xs font-bold text-black/65">Remitente</dt>
                    <dd className="text-sm font-medium text-black mt-0.5 break-all">{email.fromAddress}</dd>
                  </div>
                  {email.eventId && (
                    <div>
                      <dt className="text-xs font-bold text-black/65 flex items-center gap-1">
                        <Link2 className="h-3 w-3" />
                        Evento vinculado
                      </dt>
                      <dd className="mt-0.5">
                        <span className="bg-black px-2.5 py-0.5 text-xs font-bold text-white">
                          ID: {email.eventId.slice(0, 8)}…
                        </span>
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-xs font-bold text-black/65">Thread ID</dt>
                    <dd className="text-xs font-mono text-black/65 mt-0.5 break-all">
                      {email.threadIdExternal}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Rider extracted data */}
              {rider && (
                <div className={`p-5 ${EDITORIAL_CARD}`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-black/60" />
                      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                        Rider v{rider.versionNumber}
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 text-[11px] font-bold ${
                      rider.createdBy === "AI"
                        ? "bg-black text-white"
                        : "border border-black/30 text-black/60"
                    }`}>
                      {rider.createdBy === "AI" ? "IA" : "Manual"}
                    </span>
                  </div>
                  <dl className="space-y-2">
                    {Object.entries(rider.riderData).map(([key, value]) => (
                      <div key={key}>
                        <dt className="text-[11px] font-bold uppercase tracking-wide text-black/65">
                          {key.replace(/_/g, " ")}
                        </dt>
                        <dd className="text-xs font-medium text-black mt-0.5">{String(value)}</dd>
                      </div>
                    ))}
                  </dl>
                  {rider.notes && (
                    <p className="mt-3 text-xs font-medium text-black/65 border-t border-black/15 pt-3">
                      {rider.notes}
                    </p>
                  )}

                  {!rider.confirmedAt && (
                    <div className="mt-3 border-t border-black/15 pt-3">
                      <p className="text-xs font-bold text-[#c42e00]">
                        Lo ha sacado la IA de un email. No es el rider del evento hasta que lo confirmes.
                      </p>
                      <button onClick={() => handleConfirmRider(rider)} disabled={confirmingRider} className={`${EDITORIAL_BTN_INVERSE} mt-3`}>
                        {confirmingRider && <Loader2 className="h-3 w-3 animate-spin" />}
                        Confirmar rider
                      </button>
                    </div>
                  )}

                  {/* Version history */}
                  {riderVersions.length > 1 && (
                    <button
                      onClick={() => setShowVersions((v) => !v)}
                      className="mt-4 w-full flex items-center justify-between text-xs font-bold text-black/65 hover:text-black transition-colors"
                    >
                      <span className="flex items-center gap-1.5">
                        <GitBranch className="h-3.5 w-3.5" />
                        {riderVersions.length} versiones
                      </span>
                      {showVersions ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                  )}
                  {showVersions && (
                    <div className="mt-2 space-y-1">
                      {riderVersions.map((v) => (
                        <div
                          key={v.id}
                          className="flex items-center justify-between bg-[#F4F1EA] px-3 py-2"
                        >
                          <span className="text-xs font-bold text-black/70">v{v.versionNumber}</span>
                          <span className="text-[11px] font-bold text-black/65">
                            {v.createdBy === "AI" ? "IA" : "Manual"}{!v.confirmedAt && " · sin confirmar"} · {new Date(v.createdAt).toLocaleDateString("es-ES")}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tags */}
              <div className={`p-5 ${EDITORIAL_CARD}`}>
                <div className="flex items-center gap-2 mb-3">
                  <Tag className="h-4 w-4 text-black/60" />
                  <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Etiquetas</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/70">
                    {clsMeta.label}
                  </span>
                  {email.eventId && (
                    <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/70">
                      Vinculado
                    </span>
                  )}
                  {email.processingStatus === "DONE" && (
                    <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/70">
                      Procesado
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
    </PromoterPage>
  )
}
