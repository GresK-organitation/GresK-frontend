"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"
import { getGmailStatus } from "@/lib/api/email"
import { sendByEmail } from "@/lib/api/sharing"
import type { DocumentKind } from "@/lib/api/types/sharing"
import { errorMessage, toast } from "@/lib/toast"
import { DocumentDialog, FIELD, VALIDITY } from "./document-dialog"

/** Envío desde el Gmail de la promotora, con el PDF adjunto, el enlace o ambos. */
export function SendDialog({
  kind,
  id,
  defaultTo,
  defaultSubject,
  onClose,
  onSent,
  onMarkSent,
}: {
  kind: DocumentKind
  id: string
  defaultTo?: string | null
  defaultSubject: string
  onClose: () => void
  onSent?: () => void
  /** Solo para un borrador: marcarlo como enviado sin mandar nada desde aquí. */
  onMarkSent?: () => void
}) {
  const noun = kind === "contract" ? "el contrato" : "el rider"
  const [gmail, setGmail] = useState<{ connected: boolean; gmailAddress: string | null } | null>(null)
  const [to, setTo] = useState(defaultTo ?? "")
  const [subject, setSubject] = useState(defaultSubject)
  const [message, setMessage] = useState(`Hola:\n\nTe envío ${noun}. Cualquier duda, me dices.\n\nUn saludo`)
  const [attachPdf, setAttachPdf] = useState(true)
  const [includeLink, setIncludeLink] = useState(false)
  const [days, setDays] = useState(30)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    getGmailStatus().then(setGmail).catch(() => setGmail({ connected: false, gmailAddress: null }))
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    try {
      await sendByEmail(kind, id, { to: to.trim(), subject, message, attachPdf, includeLink, expiresInDays: includeLink ? days : null })
      toast.success(`Enviado a ${to.trim()}`)
      onSent?.()
      onClose()
    } catch (err) {
      toast.error(errorMessage(err, "No se pudo enviar el correo"))
      setSending(false)
    }
  }

  return (
    <DocumentDialog title={kind === "contract" ? "Enviar contrato" : "Enviar rider"} onClose={onClose}>
      {gmail && !gmail.connected && (
        <p className="border border-[#FF3B00] px-3 py-2 text-sm text-black">
          Para enviar desde aquí, <Link href="/promoter/emails/settings" className="font-semibold underline">conecta tu Gmail</Link>.
        </p>
      )}
      <form onSubmit={submit} className="space-y-3">
        {gmail?.connected && <p className="text-xs text-black/65">Se envía desde {gmail.gmailAddress}.</p>}
        <label className="block text-sm font-semibold text-black">
          Para
          <input type="email" required value={to} onChange={(e) => setTo(e.target.value)} className={`mt-1 font-normal ${FIELD}`} />
        </label>
        <label className="block text-sm font-semibold text-black">
          Asunto
          <input required maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} className={`mt-1 font-normal ${FIELD}`} />
        </label>
        <label className="block text-sm font-semibold text-black">
          Mensaje
          <textarea required rows={5} maxLength={5000} value={message} onChange={(e) => setMessage(e.target.value)} className={`mt-1 resize-y font-normal ${FIELD}`} />
        </label>
        <label className="flex items-center gap-2 text-sm text-black">
          <input type="checkbox" checked={attachPdf} onChange={(e) => setAttachPdf(e.target.checked)} className="accent-black" />
          Adjuntar el PDF
        </label>
        <div className="flex flex-wrap items-center gap-2 text-sm text-black">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={includeLink} onChange={(e) => setIncludeLink(e.target.checked)} className="accent-black" />
            Incluir enlace público
          </label>
          {includeLink && (
            <select aria-label="Validez del enlace" value={days} onChange={(e) => setDays(Number(e.target.value))} className="border border-black px-2 py-1 text-xs">
              {VALIDITY.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
            </select>
          )}
        </div>
        <button type="submit" disabled={sending || !gmail?.connected || (!attachPdf && !includeLink)} className={EDITORIAL_BTN_INVERSE}>
          {sending ? "Enviando…" : "Enviar"}
        </button>
      </form>
      {onMarkSent && (
        <p className="border-t border-black/20 pt-3 text-sm text-black">
          ¿Lo mandas por tu cuenta?{" "}
          <button type="button" onClick={() => { onMarkSent(); onClose() }} className="font-semibold underline underline-offset-4">
            Solo marcar como enviado
          </button>
        </p>
      )}
    </DocumentDialog>
  )
}
