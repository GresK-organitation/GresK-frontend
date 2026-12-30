"use client"

import { useState } from "react"
import { AlertTriangle, Loader2, RefreshCw } from "lucide-react"
import { EDITORIAL_BTN } from "@/components/ui/editorial"
import { reprocessEmail } from "@/lib/api/email"
import type { EmailDetailResponse } from "@/lib/api/types/email"
import { errorMessage, toast } from "@/lib/toast"

const PROCESSING_ERRORS: Record<NonNullable<EmailDetailResponse["lastError"]>, string> = {
  AI_UNAVAILABLE: "la IA no está disponible",
  AI_BAD_RESPONSE: "la IA ha dado una respuesta que no se entiende",
  AI_LIMIT_REACHED: "hoy ya se ha usado toda la IA disponible para tu cuenta. Mañana se clasifica solo",
  UNEXPECTED: "ha fallado algo por nuestra parte",
}

/** La IA no ha podido leer el email: motivo y botón para reintentar. */
export function EmailProcessingError({ email, onRetried }: {
  email: EmailDetailResponse
  onRetried: (email: EmailDetailResponse) => void
}) {
  const [reprocessing, setReprocessing] = useState(false)

  async function handleReprocess() {
    setReprocessing(true)
    try {
      onRetried(await reprocessEmail(email.id))
      toast.success("Reintentando el procesado IA…")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo reintentar el procesado."))
    } finally {
      setReprocessing(false)
    }
  }

  return (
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
  )
}
