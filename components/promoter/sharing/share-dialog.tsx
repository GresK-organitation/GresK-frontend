"use client"

import { useCallback, useEffect, useState } from "react"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, SkeletonBlock } from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import { createShare, getShare, publicUrl, revokeShare } from "@/lib/api/sharing"
import type { DocumentKind, ShareInfo } from "@/lib/api/types/sharing"
import { errorMessage, toast } from "@/lib/toast"
import { DocumentDialog, FIELD, VALIDITY } from "./document-dialog"

const when = (iso: string) =>
  new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })

export function ShareDialog({ kind, id, onClose }: { kind: DocumentKind; id: string; onClose: () => void }) {
  const [share, setShare] = useState<ShareInfo | null>(null)
  const [days, setDays] = useState(30)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const load = useCallback(
    () => getShare(kind, id).then(setShare).catch(() => setFailed(true)),
    [kind, id],
  )
  useEffect(() => { void load() }, [load])

  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true)
    try {
      await action()
      await load()
    } catch (e) {
      toast.error(errorMessage(e, failure))
    } finally {
      setBusy(false)
    }
  }

  async function copy(token: string) {
    await navigator.clipboard.writeText(publicUrl(kind, id, token))
    toast.success("Enlace copiado")
  }

  const active = share?.token && !share.expired ? share : null

  return (
    <DocumentDialog title="Enlace público" onClose={onClose}>
      <p className="flex items-center gap-2 text-sm text-black/70">
        Cualquiera que tenga el enlace puede verlo, sin cuenta. <HelpTip term="enlacepublico" />
      </p>
      {failed && <p className="text-sm text-[#FF3B00]">No se pudo consultar el enlace.</p>}
      {!failed && !share && <SkeletonBlock className="h-24" />}

      {active && (
        <>
          <input readOnly aria-label="Dirección del enlace" value={publicUrl(kind, id, active.token!)} onFocus={(e) => e.target.select()} className={FIELD} />
          <ul className="text-sm text-black">
            <li>{active.expiresAt ? `Caduca el ${when(active.expiresAt)}` : "No caduca"}</li>
            <li>
              {active.viewCount === 0
                ? "Todavía no se ha abierto"
                : `Abierto ${active.viewCount} ve${active.viewCount === 1 ? "z" : "ces"}, la última el ${when(active.lastViewedAt!)}`}
            </li>
          </ul>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => void copy(active.token!)} className={EDITORIAL_BTN_INVERSE}>Copiar</button>
            <button type="button" disabled={busy} className="text-sm font-semibold text-[#FF3B00] underline underline-offset-4"
              onClick={() => { if (window.confirm("¿Anular el enlace? Quien lo tenga dejará de poder abrirlo.")) void run(() => revokeShare(kind, id), "No se pudo anular el enlace") }}>
              Anular enlace
            </button>
          </div>
        </>
      )}

      {share && (
        <div className="flex flex-wrap items-end gap-3 border-t border-black/20 pt-4">
          {share.expired && <p className="w-full text-sm text-black">El enlace anterior ha caducado.</p>}
          <label className="text-sm font-semibold text-black">
            {active ? "Cambiar validez" : "Validez"}
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} className={`mt-1 font-normal ${FIELD}`}>
              {VALIDITY.map(([v, text]) => <option key={v} value={v}>{text}{v ? " desde hoy" : ""}</option>)}
            </select>
          </label>
          <button type="button" disabled={busy} className={EDITORIAL_BTN}
            onClick={() => void run(() => createShare(kind, id, days), "No se pudo crear el enlace")}>
            {active ? "Aplicar" : "Crear enlace"}
          </button>
        </div>
      )}
    </DocumentDialog>
  )
}
