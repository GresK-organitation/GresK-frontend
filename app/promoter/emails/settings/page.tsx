"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Mail, CheckCircle2, Unlink, Loader2, ShieldCheck, Zap, GitBranch } from "lucide-react"
import { GmailLabelCard } from "@/components/promoter/email/gmail-label-card"
import { getGmailStatus, getGmailAuthUrl, disconnectGmail } from "@/lib/api/email"
import type { GmailStatus } from "@/lib/api/types/email"
import { errorMessage, toast } from "@/lib/toast"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialBackLink,
  EditorialPageTitle,
  PromoterPage,
  SkeletonBlock,
} from "@/components/ui/editorial"

export default function GmailSettingsPage() {
  return (
    <Suspense>
      <GmailSettingsContent />
    </Suspense>
  )
}

/** Por qué ha vuelto de Google sin conectar. */
const CONNECT_ERRORS: Record<string, string> = {
  GMAIL_ACCESS_DENIED: "No has dado permiso para usar tu Gmail",
  GMAIL_NOT_CONNECTED: "Google no ha dado un permiso duradero. Vuelve a conectar y acepta los dos permisos",
  INVALID_OAUTH_STATE: "La conexión ha caducado. Vuelve a empezar",
}
const CONNECT_FAILED = "No se ha podido conectar Gmail. Prueba dentro de un rato"

const SYNC_ERRORS: Record<NonNullable<GmailStatus["lastError"]>, string> = {
  AUTHORIZATION_LOST: "Google ha retirado el permiso. Vuelve a conectar para seguir recibiendo y enviando emails.",
  GMAIL_UNAVAILABLE: "Gmail no contestó en la última lectura. Lo volvemos a intentar solos.",
  MESSAGES_PENDING: "Algún mensaje no se pudo traer. Lo volvemos a intentar solos.",
  UNEXPECTED: "La última lectura falló. Lo volvemos a intentar solos.",
}

function GmailSettingsContent() {
  const searchParams = useSearchParams()
  const justConnected = searchParams.get("connected") === "true"
  const connectError = searchParams.get("error")

  const [gmail, setGmail]                 = useState<GmailStatus | null>(null)
  const [loading, setLoading]             = useState(true)
  const [connecting, setConnecting]       = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)
  const connected = gmail?.connected ?? false

  useEffect(() => {
    getGmailStatus()
      .then(setGmail)
      .catch((e) => toast.error(errorMessage(e, "No se ha podido cargar el estado de Gmail.")))
      .finally(() => setLoading(false))
  }, [])

  async function handleConnect() {
    setConnecting(true)
    try {
      window.location.href = await getGmailAuthUrl()
    } catch (e) {
      toast.error(errorMessage(e, CONNECT_FAILED))
      setConnecting(false)
    }
  }

  async function handleDisconnect() {
    setDisconnecting(true)
    try {
      await disconnectGmail()
      setGmail(null)
    } catch (e) {
      toast.error(errorMessage(e, "No se ha podido desconectar Gmail."))
    } finally {
      setDisconnecting(false)
    }
  }

  return (
    <PromoterPage>
          {/* Back */}
          <EditorialBackLink href="/promoter/emails" label="BANDEJA DE ENTRADA" />

          {/* Header */}
          <EditorialPageTitle eyebrow="Configuración" title="Conexión Gmail" />

          {/* Success banner */}
          {justConnected && connected && (
            <div className="mb-6 flex items-center gap-2 border border-black bg-black px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Gmail conectado correctamente
            </div>
          )}

          {connectError && (
            <div role="alert" className="mb-6 border border-[#FF3B00] bg-white px-4 py-3 text-sm font-bold text-[#c42e00]">
              {CONNECT_ERRORS[connectError] ?? CONNECT_FAILED}
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              <SkeletonBlock className="h-36" />
              <SkeletonBlock className="h-48" />
            </div>
          ) : (
            <div className="space-y-6">

              {/* Connection status card */}
              <div className={`border border-black p-6 ${connected ? "bg-white" : "bg-[#F4F1EA]"}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className={`border border-black p-3 ${connected ? "bg-black" : "bg-white"}`}>
                      <Mail className={`h-5 w-5 ${connected ? "text-white" : "text-black/60"}`} />
                    </div>
                    <div>
                      <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">
                        {connected ? "Gmail conectado" : gmail?.status === "EXPIRED" ? "Hay que volver a conectar Gmail" : "Gmail no conectado"}
                      </h2>
                      {gmail?.gmailAddress ? (
                        <p className="mt-0.5 font-mono text-xs text-black/65">{gmail.gmailAddress}</p>
                      ) : (
                        <p className="mt-0.5 font-mono text-xs text-black/60">
                          Conecta tu cuenta y elige qué correos entran
                        </p>
                      )}
                      {gmail?.lastError && (
                        <p className="mt-2 text-xs font-bold text-[#c42e00]">{SYNC_ERRORS[gmail.lastError]}</p>
                      )}
                    </div>
                  </div>
                  {connected && (
                    <div className="flex shrink-0 items-center gap-1.5 border border-black bg-white px-3 py-1.5">
                      <span className="h-1.5 w-1.5 bg-black" />
                      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black">Activo</span>
                    </div>
                  )}
                </div>

                <div className="mt-5">
                  {connected ? (
                    <button
                      onClick={handleDisconnect}
                      disabled={disconnecting}
                      className={`${EDITORIAL_BTN} hover:bg-[#FF3B00] hover:text-black`}
                    >
                      {disconnecting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Unlink className="h-4 w-4" />
                      )}
                      Desconectar gmail
                    </button>
                  ) : (
                    <button
                      onClick={handleConnect}
                      disabled={connecting}
                      className={EDITORIAL_BTN_INVERSE}
                    >
                      {connecting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Mail className="h-4 w-4" />
                      )}
                      Conectar con google
                    </button>
                  )}
                </div>
              </div>

              {connected && gmail && <GmailLabelCard label={gmail.label} onChange={setGmail} />}

              {/* How it works */}
              <div className={`p-6 ${EDITORIAL_CARD}`}>
                <p className="mb-4 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                  Cómo funciona
                </p>
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-black bg-white font-mono text-xs font-black text-black">
                      1
                    </div>
                    <div>
                      <p className="font-sans text-sm font-black uppercase tracking-tight text-black">Tú marcas qué correos entran</p>
                      <p className="mt-0.5 font-mono text-[11px] text-black/60">
                        Solo entran las conversaciones con la etiqueta de Gmail que elijas. Llegan al momento o, como mucho, en 15 minutos.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-black bg-white font-mono text-xs font-black text-black">
                      2
                    </div>
                    <div>
                      <p className="font-sans text-sm font-black uppercase tracking-tight text-black">Cómo se clasifica cada email</p>
                      <p className="mt-0.5 font-mono text-[11px] text-black/60">
                        Primero unas reglas y, solo si hacen falta, la IA. Se clasifica cada email etiquetado y se sacan los datos importantes. La IA no recibe la dirección completa de quien escribe.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-black bg-white font-mono text-xs font-black text-black">
                      3
                    </div>
                    <div>
                      <p className="font-sans text-sm font-black uppercase tracking-tight text-black">Borrador de respuesta generado</p>
                      <p className="mt-0.5 font-mono text-[11px] text-black/60">
                        Claude genera un borrador contextual. Tú lo revisas y lo envías con un clic.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Security + pipeline info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="border border-black bg-white p-4">
                  <ShieldCheck className="h-5 w-5 text-black mb-2" />
                  <p className="font-sans text-xs font-black uppercase tracking-tight text-black">AES-256-GCM</p>
                  <p className="mt-0.5 font-mono text-[11px] text-black/60">Tokens cifrados en base de datos</p>
                </div>
                <div className="border border-black bg-white p-4">
                  <Zap className="h-5 w-5 text-black mb-2" />
                  <p className="font-sans text-xs font-black uppercase tracking-tight text-black">Límite diario</p>
                  <p className="mt-0.5 font-mono text-[11px] text-black/60">La IA tiene un tope de uso por cuenta y día</p>
                </div>
                <div className="border border-black bg-white p-4">
                  <GitBranch className="h-5 w-5 text-black mb-2" />
                  <p className="font-sans text-xs font-black uppercase tracking-tight text-black">Nada sale solo</p>
                  <p className="mt-0.5 font-mono text-[11px] text-black/60">Ninguna respuesta se envía sin que la apruebes</p>
                </div>
              </div>
            </div>
          )}
    </PromoterPage>
  )
}
