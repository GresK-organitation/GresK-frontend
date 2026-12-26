"use client"

import { useEffect, useState } from "react"
import { Loader2, Sparkles } from "lucide-react"
import { EDITORIAL_BTN, EDITORIAL_CARD } from "@/components/ui/editorial"
import { NegotiationView } from "@/components/promoter/email/negotiation-view"
import { getEmailNegotiation, refreshEmailNegotiation } from "@/lib/api/email"
import type { Negotiation } from "@/lib/api/types/email"
import { errorMessage, toast } from "@/lib/toast"

/** Negociación del hilo en el detalle de un email: se muestra si existe y se puede generar o actualizar. */
export function EmailNegotiationSection({ emailId, threadSize }: { emailId: string; threadSize: number }) {
  const [negotiation, setNegotiation] = useState<Negotiation | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    getEmailNegotiation(emailId)
      .then((n) => { if (!cancelled) { setNegotiation(n); setLoaded(true) } })
      .catch(() => { if (!cancelled) setLoaded(true) })
    return () => { cancelled = true }
  }, [emailId, threadSize])

  async function refresh() {
    setBusy(true)
    try {
      setNegotiation(await refreshEmailNegotiation(emailId))
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo generar el resumen de la negociación."))
    } finally {
      setBusy(false)
    }
  }

  if (!loaded) return null
  if (negotiation) return <NegotiationView negotiation={negotiation} onRefresh={refresh} refreshing={busy} />

  // Un hilo de un solo mensaje no es una negociación todavía: no se ofrece
  if (threadSize < 2) return null
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 ${EDITORIAL_CARD}`}>
      <p className="text-sm font-medium text-black/65">
        Resume la negociación de este hilo: condiciones vigentes, cambios y lo que falta por cerrar.
      </p>
      <button onClick={refresh} disabled={busy} className={EDITORIAL_BTN}>
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
        Resumir negociación
      </button>
    </div>
  )
}
