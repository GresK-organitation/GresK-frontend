"use client"

import { useRef, useState } from "react"
import { Loader2, Paperclip, Send, X } from "lucide-react"
import Link from "next/link"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, EDITORIAL_INPUT } from "@/components/ui/editorial"
import { REPLY_ALLOWED_EXTENSIONS, REPLY_MAX_FILES, REPLY_MAX_TOTAL_BYTES, replyToEmail } from "@/lib/api/email"
import type { EmailDetailResponse } from "@/lib/api/types/email"
import { ApiError } from "@/lib/api/client"
import { errorMessage, toast } from "@/lib/toast"

/**
 * Respuesta manual a un email: se envía desde el Gmail de la promotora y queda en el mismo hilo.
 * Sirve también cuando la IA no generó borrador (p. ej. un email que falló al procesarse).
 */
export function EmailReplyComposer({
  email,
  onSent,
}: {
  email: EmailDetailResponse
  onSent: (sent: EmailDetailResponse) => void
}) {
  const [open, setOpen] = useState(false)
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [sending, setSending] = useState(false)
  const [needsGmail, setNeedsGmail] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const fileInput = useRef<HTMLInputElement>(null)

  const defaultSubject = /^re:/i.test(email.subject) ? email.subject : `Re: ${email.subject}`
  const recipient = email.direction === "OUTBOUND" ? email.toAddresses[0] : email.fromAddress

  function addFiles(list: FileList | null) {
    if (!list) return
    const next = [...files]
    for (const f of Array.from(list)) {
      const ext = f.name.split(".").pop()?.toLowerCase() ?? ""
      if (!REPLY_ALLOWED_EXTENSIONS.includes(ext)) {
        toast.error(`«${f.name}»: tipo de archivo no permitido.`)
      } else if (next.length >= REPLY_MAX_FILES) {
        toast.error(`Máximo ${REPLY_MAX_FILES} archivos por mensaje.`)
        break
      } else if (next.reduce((n, x) => n + x.size, f.size) > REPLY_MAX_TOTAL_BYTES) {
        toast.error("Los adjuntos superan los 20 MB por mensaje.")
      } else if (!next.some((x) => x.name === f.name && x.size === f.size)) {
        next.push(f)
      }
    }
    setFiles(next)
    if (fileInput.current) fileInput.current.value = ""
  }

  async function send() {
    if (!body.trim()) {
      toast.error("Escribe el mensaje antes de enviarlo.")
      return
    }
    setSending(true)
    setNeedsGmail(false)
    try {
      const sent = await replyToEmail(email.id, { subject: subject.trim() || undefined, body }, files)
      toast.success("Respuesta enviada desde tu Gmail.")
      setBody("")
      setSubject("")
      setFiles([])
      setOpen(false)
      onSent(sent)
    } catch (e) {
      // 409 = Gmail sin conectar o sin permiso de envío: se explica y se enlaza a los ajustes
      if (e instanceof ApiError && e.status === 409) setNeedsGmail(true)
      toast.error(errorMessage(e, "No se pudo enviar la respuesta."))
    } finally {
      setSending(false)
    }
  }

  if (!open) {
    return (
      <div className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 ${EDITORIAL_CARD}`}>
        <p className="text-sm font-medium text-black/65">
          Responder a <span className="font-bold text-black">{recipient}</span> desde tu Gmail.
        </p>
        <button onClick={() => setOpen(true)} className={EDITORIAL_BTN_INVERSE}>
          <Send className="h-3 w-3" />
          Responder
        </button>
      </div>
    )
  }

  return (
    <div className={`${EDITORIAL_CARD}`}>
      <div className="border-b border-black/15 px-6 pb-3 pt-5">
        <p className="text-sm font-bold text-black">Responder</p>
        <p className="mt-1 font-mono text-[11px] text-black/65">Para: {recipient} · se envía desde tu Gmail en el mismo hilo</p>
      </div>
      <div className="space-y-3 px-6 py-5">
        <label className="block">
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Asunto</span>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={defaultSubject}
            maxLength={500}
            className={`${EDITORIAL_INPUT} mt-1`}
          />
        </label>
        <label className="block">
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Mensaje</span>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={9}
            autoFocus
            className="mt-1 w-full resize-y border border-black bg-white p-3 text-sm leading-relaxed text-black outline-none focus:bg-[#F4F1EA]"
          />
        </label>
        <div>
          <input
            ref={fileInput}
            type="file"
            multiple
            hidden
            accept={REPLY_ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(",")}
            onChange={(e) => addFiles(e.target.files)}
          />
          <button type="button" onClick={() => fileInput.current?.click()} disabled={sending} className={EDITORIAL_BTN}>
            <Paperclip className="h-3 w-3" />
            Adjuntar archivos
          </button>
          <span className="ml-3 font-mono text-[11px] text-black/65">PDF, Word, Excel, imágenes… hasta 20 MB en total</span>
          {files.length > 0 && (
            <ul className="mt-3 divide-y divide-black/15 border border-black">
              {files.map((f) => (
                <li key={`${f.name}-${f.size}`} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span className="min-w-0 truncate text-sm font-medium text-black">{f.name}</span>
                  <span className="shrink-0 font-mono text-[11px] text-black/65">{Math.max(1, Math.round(f.size / 1024))} KB</span>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((x) => x !== f))}
                    aria-label={`Quitar ${f.name}`}
                    className="shrink-0 text-black/65 hover:text-[#c42e00]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {needsGmail && (
          <p className="border-2 border-[#FF3B00] bg-white px-4 py-3 font-mono text-[11px] text-black/70">
            Hace falta conectar tu Gmail con permiso de envío.{" "}
            <Link href="/promoter/emails/settings" className="font-bold underline">
              Ir a ajustes de Gmail
            </Link>
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 px-6 pb-5">
        <button onClick={send} disabled={sending || !body.trim()} className={EDITORIAL_BTN_INVERSE}>
          {sending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
          Enviar respuesta
        </button>
        <button onClick={() => setOpen(false)} disabled={sending} className={EDITORIAL_BTN}>
          Cancelar
        </button>
      </div>
    </div>
  )
}
