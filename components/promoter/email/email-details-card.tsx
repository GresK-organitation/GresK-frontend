import { Tag, Link2 } from "lucide-react"
import { EDITORIAL_CARD } from "@/components/ui/editorial"
import type { EmailDetailResponse } from "@/lib/api/types/email"
import { classificationLabel, confidencePercent, formatDate } from "./email-meta"

export function EmailDetailsCard({ email }: { email: EmailDetailResponse }) {
  const confidencePct = confidencePercent(email)
  return (
    <div className={`p-5 ${EDITORIAL_CARD}`}>
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 mb-4">Detalles</p>
      <dl className="space-y-3">
        <div>
          <dt className="text-xs font-bold text-black/65">Clasificación</dt>
          <dd className="text-sm font-semibold text-black mt-0.5">{classificationLabel(email)}</dd>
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
  )
}

export function EmailTagsCard({ email }: { email: EmailDetailResponse }) {
  return (
    <div className={`p-5 ${EDITORIAL_CARD}`}>
      <div className="flex items-center gap-2 mb-3">
        <Tag className="h-4 w-4 text-black/60" />
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Etiquetas</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/70">
          {classificationLabel(email)}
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
  )
}
