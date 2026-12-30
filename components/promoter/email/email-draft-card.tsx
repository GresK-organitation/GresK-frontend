"use client"

import { useState } from "react"
import { Loader2, Send, Trash2, Pencil } from "lucide-react"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"
import { editDraft, approveDraft, discardDraft } from "@/lib/api/email"
import type { DraftReplyResponse } from "@/lib/api/types/email"
import { errorMessage, toast } from "@/lib/toast"

/** Respuesta redactada por la IA: se revisa, se edita y se envía o se descarta. */
export function EmailDraftCard({ draft, onChange, onMessage }: {
  draft: DraftReplyResponse
  onChange: (draft: DraftReplyResponse) => void
  onMessage: (message: string) => void
}) {
  const [editMode, setEditMode] = useState(false)
  const [editedBody, setEditedBody] = useState(draft.editedBody ?? draft.body)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)
  const [discarding, setDiscarding] = useState(false)
  const isDone = draft.status === "SENT" || draft.status === "DISCARDED"

  async function handleSaveDraft() {
    setSaving(true)
    try {
      const updated = await editDraft(draft.id, editedBody)
      onChange(updated)
      setEditMode(false)
      onMessage("Borrador actualizado")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo guardar el borrador."))
    } finally {
      setSaving(false)
    }
  }

  async function handleApprove() {
    setSending(true)
    try {
      const updated = await approveDraft(draft.id, editMode ? editedBody : undefined)
      onChange(updated)
      setEditMode(false)
      onMessage("Respuesta enviada correctamente")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo enviar la respuesta."))
    } finally {
      setSending(false)
    }
  }

  async function handleDiscard() {
    setDiscarding(true)
    try {
      await discardDraft(draft.id)
      onChange({ ...draft, status: "DISCARDED" })
      onMessage("Borrador descartado")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo descartar el borrador."))
    } finally {
      setDiscarding(false)
    }
  }

  return (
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
  )
}
