import type { DocumentType } from "@/lib/api/types/artist"

/** Los documentos para viajar de músicos y equipo. */
export const DOCUMENT_LABELS: Record<DocumentType, string> = {
  NATIONAL_ID: "DNI",
  PASSPORT: "Pasaporte",
  WORK_VISA: "Visado de trabajo",
  RESIDENCE_PERMIT: "Permiso de residencia",
}
