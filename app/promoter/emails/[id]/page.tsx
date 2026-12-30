"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { CheckCircle2 } from "lucide-react"
import { EditorialBackLink, PromoterPage, SkeletonBlock } from "@/components/ui/editorial"
import { getEmailDetail, getRiderVersions, getPendingDrafts, getEmailThread } from "@/lib/api/email"
import type { EmailDetailResponse, DraftReplyResponse, RiderVersionResponse } from "@/lib/api/types/email"

import { EmailReplyComposer } from "@/components/promoter/email/email-reply-composer"
import { EmailAttachmentsCard } from "@/components/promoter/email/email-attachments-card"
import { EmailNegotiationSection } from "@/components/promoter/email/email-negotiation-section"
import { EmailThreadCard } from "@/components/promoter/email/email-thread-card"
import { EmailProductionLink } from "@/components/promoter/email/email-production-link"
import { EmailDetailsCard, EmailTagsCard } from "@/components/promoter/email/email-details-card"
import { EmailDraftCard } from "@/components/promoter/email/email-draft-card"
import { EmailMessageCard } from "@/components/promoter/email/email-message-card"
import { EmailProcessingError } from "@/components/promoter/email/email-processing-error"
import { EmailRiderCard } from "@/components/promoter/email/email-rider-card"

export default function EmailDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const [email, setEmail] = useState<EmailDetailResponse | null>(null)
  const [draft, setDraft] = useState<DraftReplyResponse | null>(null)
  const [thread, setThread] = useState<EmailDetailResponse[]>([])
  const [riderVersions, setRiderVersions] = useState<RiderVersionResponse[]>([])
  const [loading, setLoading] = useState(true)

  const [actionMsg, setActionMsg] = useState<string | null>(null)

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
        }
      } catch { /* siguiente intento */ }
      if (tries >= 15) clearInterval(timer)
    }, 4000)
    return () => clearInterval(timer)
  }, [email, id])

  function showMessage(message: string) {
    setActionMsg(message)
    setTimeout(() => setActionMsg(null), 2500)
  }

  async function handleLinkChanged(updated: EmailDetailResponse) {
    setEmail(updated)
    getEmailThread(id).then(setThread).catch(() => {})
  }

  async function handleReplySent() {
    getEmailThread(id).then(setThread).catch(() => {})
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

          <EmailMessageCard email={email} />

          {draft && (
            <EmailDraftCard key={draft.id} draft={draft} onChange={setDraft} onMessage={showMessage} />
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
            <EmailProcessingError email={email} onRetried={setEmail} />
          )}
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          <EmailDetailsCard email={email} />

          {riderVersions.length > 0 && <EmailRiderCard versions={riderVersions} onChange={setRiderVersions} />}

          <EmailTagsCard email={email} />
        </div>
      </div>
    </PromoterPage>
  )
}
