"use client"

import { useEffect, useState } from "react"
import { EDITORIAL_CARD } from "@/components/ui/editorial"
import { AttachmentRow } from "@/components/promoter/email/attachment-row"
import { getEmailAttachments } from "@/lib/api/email"
import type { EmailAttachment } from "@/lib/api/types/email"

/** Adjuntos de un email. No se pinta si no tiene ninguno. `linked` indica si el email ya tiene producción. */
export function EmailAttachmentsCard({ emailId, linked }: { emailId: string; linked: boolean }) {
  const [items, setItems] = useState<EmailAttachment[]>([])

  useEffect(() => {
    let cancelled = false
    getEmailAttachments(emailId).then((r) => !cancelled && setItems(r)).catch(() => {})
    return () => { cancelled = true }
  }, [emailId])

  if (items.length === 0) return null

  const pending = items.filter((i) => i.reviewStatus === "PENDING_REVIEW").length
  return (
    <div className={`overflow-hidden ${EDITORIAL_CARD}`}>
      <div className="border-b border-black/15 px-6 py-4">
        <p className="text-sm font-bold text-black">
          Adjuntos · {items.length}
          {pending > 0 && <span className="ml-2 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">{pending} por validar</span>}
        </p>
        {!linked && pending > 0 && (
          <p className="mt-1 text-xs text-black/65">Vincula el email a una producción para poder validar sus documentos.</p>
        )}
      </div>
      <ul className="divide-y divide-black/15">
        {items.map((a) => (
          <AttachmentRow
            key={a.id}
            attachment={a}
            canAccept={linked}
            onChanged={(u) => setItems((prev) => prev.map((p) => (p.id === u.id ? { ...p, ...u } : p)))}
          />
        ))}
      </ul>
    </div>
  )
}
