"use client"

import { useState } from "react"
import { Mail, ChevronDown, ChevronUp } from "lucide-react"
import { EDITORIAL_CARD } from "@/components/ui/editorial"
import type { EmailDetailResponse } from "@/lib/api/types/email"
import { classificationLabel, confidencePercent, formatDate, STATUS_ICON } from "./email-meta"

/** El email tal y como llegó: asunto, remitente, etiquetas y texto. */
export function EmailMessageCard({ email }: { email: EmailDetailResponse }) {
  const [showBody, setShowBody] = useState(true)
  const confidencePct = confidencePercent(email)

  return (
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
            {classificationLabel(email)}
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
  )
}
