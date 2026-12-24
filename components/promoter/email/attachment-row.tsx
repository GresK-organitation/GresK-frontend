"use client"

import { useState } from "react"
import { Check, Download, Loader2, Paperclip, X } from "lucide-react"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, editorialStatusBadge } from "@/components/ui/editorial"
import { downloadAttachment, reviewAttachment } from "@/lib/api/email"
import type { AttachmentKind, AttachmentReviewStatus, EmailAttachment } from "@/lib/api/types/email"
import { errorMessage, toast } from "@/lib/toast"

export const KIND_LABEL: Record<AttachmentKind, string> = {
  CONTRATO: "Contrato",
  RIDER: "Rider",
  LIQUIDACION: "Liquidación",
  FACTURA: "Factura",
  OTRO: "Otro",
}

const STATUS_META: Record<AttachmentReviewStatus, { label: string; tone: "info" | "success" | "neutral" | "error" }> = {
  PENDING_REVIEW: { label: "Por validar", tone: "info" },
  ACCEPTED: { label: "Validado", tone: "success" },
  REJECTED: { label: "Rechazado", tone: "neutral" },
  BLOCKED: { label: "Bloqueado", tone: "error" },
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Fila de un adjunto: descarga, tipo corregible y validación. `canAccept` es false mientras el email
 * no esté vinculado a una producción (el documento no tendría ficha a la que pertenecer).
 */
export function AttachmentRow({
  attachment,
  canAccept,
  onChanged,
}: {
  attachment: EmailAttachment
  canAccept: boolean
  onChanged: (updated: EmailAttachment) => void
}) {
  const [kind, setKind] = useState<AttachmentKind>(attachment.kind)
  const [busy, setBusy] = useState<"download" | "accept" | "reject" | null>(null)
  const pending = attachment.reviewStatus === "PENDING_REVIEW"
  const blocked = attachment.reviewStatus === "BLOCKED"
  const status = STATUS_META[attachment.reviewStatus]

  async function download() {
    setBusy("download")
    try {
      await downloadAttachment(attachment.id)
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo descargar el documento."))
    } finally {
      setBusy(null)
    }
  }

  async function review(decision: "accept" | "reject") {
    setBusy(decision)
    try {
      const updated = await reviewAttachment(
        attachment.id,
        decision === "accept" ? { decision: "ACCEPT", kind } : { decision: "REJECT" },
      )
      toast.success(decision === "accept" ? "Documento validado en la producción." : "Documento rechazado.")
      onChanged(updated)
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo guardar la validación."))
    } finally {
      setBusy(null)
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-4">
      <Paperclip className="h-4 w-4 shrink-0 text-black/60" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-black">{attachment.filename}</p>
        <p className="truncate font-mono text-[11px] text-black/65">
          {formatSize(attachment.sizeBytes)}
          {attachment.sender ? ` · ${attachment.sender}` : ""}
          {attachment.emailSubject ? ` · ${attachment.emailSubject}` : ""}
        </p>
        {blocked && attachment.blockReason && (
          <p className="mt-0.5 text-xs font-medium text-[#FF3B00]">{attachment.blockReason}</p>
        )}
      </div>

      {blocked ? null : pending ? (
        <label className="flex items-center gap-2 font-mono text-[11px] text-black/65">
          Tipo
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as AttachmentKind)}
            className="border border-black bg-white px-2 py-1 font-mono text-xs text-black"
          >
            {(Object.keys(KIND_LABEL) as AttachmentKind[]).map((k) => (
              <option key={k} value={k}>{KIND_LABEL[k]}</option>
            ))}
          </select>
        </label>
      ) : (
        <span className={editorialStatusBadge("neutral")}>{KIND_LABEL[attachment.kind]}</span>
      )}

      <span className={editorialStatusBadge(status.tone)}>{status.label}</span>

      {!blocked && <div className="flex flex-wrap items-center gap-2">
        <button onClick={download} disabled={busy !== null} className={EDITORIAL_BTN} aria-label={`Descargar ${attachment.filename}`}>
          {busy === "download" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
          Descargar
        </button>
        {pending && (
          <>
            <button
              onClick={() => review("accept")}
              disabled={busy !== null || !canAccept}
              title={canAccept ? undefined : "Vincula el email a una producción para poder validarlo"}
              className={EDITORIAL_BTN_INVERSE}
            >
              {busy === "accept" ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
              Validar
            </button>
            <button onClick={() => review("reject")} disabled={busy !== null} className={EDITORIAL_BTN}>
              {busy === "reject" ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}
              Rechazar
            </button>
          </>
        )}
      </div>}
    </li>
  )
}
