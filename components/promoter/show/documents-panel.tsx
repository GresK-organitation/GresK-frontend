"use client"

import { useEffect, useState } from "react"
import { EDITORIAL_CARD, EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import { AttachmentRow } from "@/components/promoter/email/attachment-row"
import { getShowDocuments } from "@/lib/api/email"
import type { EmailAttachment } from "@/lib/api/types/email"
import { errorMessage } from "@/lib/toast"

/**
 * Documentos de la producción: los adjuntos de sus emails (contratos, riders, liquidaciones…).
 * Lo recién llegado queda "Por validar" hasta que la promotora lo acepta o lo rechaza.
 */
export function DocumentsPanel({ showId }: { showId: string }) {
  const [items, setItems] = useState<EmailAttachment[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getShowDocuments(showId)
      .then((r) => !cancelled && setItems(r))
      .catch((e) => !cancelled && setError(errorMessage(e, "No se pudieron cargar los documentos.")))
    return () => { cancelled = true }
  }, [showId])

  function replace(updated: EmailAttachment) {
    setItems((prev) => prev && prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)))
  }

  if (error) return <p className="border-2 border-[#FF3B00] bg-white px-4 py-3 text-sm text-black/80">{error}</p>
  if (!items) return <SkeletonBlock className="h-40" />

  const pending = items.filter((i) => i.reviewStatus === "PENDING_REVIEW")
  const rest = items.filter((i) => i.reviewStatus !== "PENDING_REVIEW")

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-black">Documentos</h2>
        <p className="text-sm text-black/65">
          Archivos adjuntos en los emails de esta producción. Valida los que sean buenos para dejarlos en su ficha.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyBlock
          title="Sin documentos"
          description="Los adjuntos de los emails vinculados a esta producción aparecerán aquí para que los valides."
        />
      ) : (
        <>
          {pending.length > 0 && (
            <section aria-label="Por validar">
              <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF3B00]">
                Por validar · {pending.length}
              </p>
              <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
                {pending.map((a) => <AttachmentRow key={a.id} attachment={a} canAccept onChanged={replace} />)}
              </ul>
            </section>
          )}
          {rest.length > 0 && (
            <section aria-label="Validados y rechazados">
              <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                Historial · {rest.length}
              </p>
              <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
                {rest.map((a) => <AttachmentRow key={a.id} attachment={a} canAccept onChanged={replace} />)}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
