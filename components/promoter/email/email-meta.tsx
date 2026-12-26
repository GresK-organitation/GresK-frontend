import { Clock, CheckCircle2, AlertTriangle, XCircle, Loader2 } from "lucide-react"
import type { EmailDetailResponse, EmailClassification, ProcessingStatus } from "@/lib/api/types/email"
import type { ReactNode } from "react"

const CLASSIFICATION_LABELS: Record<EmailClassification, string> = {
  RIDER:        "Rider técnico",
  CACHE:        "Caché / Honorarios",
  HORARIO:      "Horario / Prueba de sonido",
  CONTRATO:     "Contrato",
  LOGISTICA:    "Logística",
  CONFIRMACION: "Confirmación",
  CAMBIO:       "Cambio / Modificación",
  LIQUIDACION:  "Liquidación",
  FACTURA:      "Factura",
  CONTINUATION: "Continuación de hilo",
  OTRO:         "Otro",
}

export const STATUS_ICON: Record<ProcessingStatus, ReactNode> = {
  PENDING:     <Clock className="h-4 w-4 text-black/60" />,
  PROCESSING:  <Loader2 className="h-4 w-4 animate-spin text-black/60" />,
  DONE:        <CheckCircle2 className="h-4 w-4 text-black/60" />,
  FAILED:      <AlertTriangle className="h-4 w-4 text-[#c42e00]" />,
  DEAD_LETTER: <XCircle className="h-4 w-4 text-[#c42e00]" />,
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  })
}

export function classificationLabel(email: EmailDetailResponse): string {
  return email.classification ? CLASSIFICATION_LABELS[email.classification] : "Sin clasificar"
}

export function confidencePercent(email: EmailDetailResponse): number | null {
  return email.classificationConfidence != null ? Math.round(email.classificationConfidence * 100) : null
}
