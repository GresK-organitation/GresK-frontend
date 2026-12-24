"use client"

import { useState } from "react"
import { EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"
import { signContract, uploadSignedPdf } from "@/lib/api/contract"
import type { ContractResponse } from "@/lib/api/types/contract"
import { errorMessage, toast } from "@/lib/toast"
import { DocumentDialog } from "./document-dialog"

/** La firma se hace fuera: aquí se sube el PDF firmado, que deja el contrato como firmado. */
export function SignDialog({
  contractId,
  onClose,
  onSigned,
}: {
  contractId: string
  onClose: () => void
  onSigned: (contract: ContractResponse) => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<ContractResponse>) {
    setBusy(true)
    try {
      onSigned(await action())
      toast.success("Contrato firmado")
      onClose()
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo registrar la firma"))
      setBusy(false)
    }
  }

  return (
    <DocumentDialog title="Registrar firma" onClose={onClose}>
      <p className="text-sm text-black">Sube el PDF ya firmado por las dos partes. El contrato quedará como firmado y no se podrá deshacer.</p>
      <input type="file" accept="application/pdf,.pdf" aria-label="PDF firmado" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm" />
      <p className="text-xs text-black/65">PDF de hasta 15 MB.</p>
      <button type="button" disabled={!file || busy} className={EDITORIAL_BTN_INVERSE} onClick={() => file && void run(() => uploadSignedPdf(contractId, file))}>
        Subir y marcar como firmado
      </button>
      <p className="border-t border-black/20 pt-3 text-sm text-black">
        ¿No tienes el PDF todavía?{" "}
        <button type="button" disabled={busy} className="font-semibold underline underline-offset-4"
          onClick={() => { if (window.confirm("¿Marcar como firmado sin PDF? No se puede deshacer.")) void run(() => signContract(contractId)) }}>
          Marcar como firmado sin PDF
        </button>
      </p>
    </DocumentDialog>
  )
}
