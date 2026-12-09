"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Mail, CheckCircle2, Unlink, Loader2, ShieldCheck, Zap, GitBranch } from "lucide-react"
import { getGmailStatus, getGmailAuthUrl, disconnectGmail } from "@/lib/api/emails"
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

function GmailSettingsContent() {
  const searchParams = useSearchParams()

  const [connected, setConnected]         = useState(false)
  const [gmailAddress, setGmailAddress]   = useState<string | null>(null)
  const [loading, setLoading]             = useState(true)
  const [connecting, setConnecting]       = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)
  const [successMsg, setSuccessMsg]       = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const status = await getGmailStatus()
        setConnected(status.connected)
        setGmailAddress(status.gmailAddress)
      } finally {
        setLoading(false)
      }
    }
    load()

    // Handle OAuth callback redirect with ?connected=true
    if (searchParams.get("connected") === "true") {
      setSuccessMsg("Gmail conectado correctamente")
      setConnected(true)
      setGmailAddress("promotor@gresk.es")
      setTimeout(() => setSuccessMsg(null), 4000)
    }
  }, [searchParams])

  async function handleConnect() {
    setConnecting(true)
    try {
      const url = await getGmailAuthUrl()
      window.location.href = url
    } catch {
      setConnecting(false)
    }
  }

  async function handleDisconnect() {
    setDisconnecting(true)
    try {
      await disconnectGmail()
      setConnected(false)
      setGmailAddress(null)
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
          {successMsg && (
            <div className="mb-6 flex items-center gap-2 border border-black bg-black px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {successMsg}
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
                        {connected ? "Gmail conectado" : "Gmail no conectado"}
                      </h2>
                      {connected && gmailAddress ? (
                        <p className="mt-0.5 font-mono text-xs text-black/60">{gmailAddress}</p>
                      ) : (
                        <p className="mt-0.5 font-mono text-xs text-black/60">
                          Conecta tu cuenta para empezar a recibir emails
                        </p>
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

              {/* How it works */}
              <div className={`p-6 ${EDITORIAL_CARD}`}>
                <p className="mb-4 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                  Cómo funciona el EIE
                </p>
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-black bg-white font-mono text-xs font-black text-black">
                      1
                    </div>
                    <div>
                      <p className="font-sans text-sm font-black uppercase tracking-tight text-black">Gmail notifica emails nuevos</p>
                      <p className="mt-0.5 font-mono text-[11px] text-black/60">
                        A través de Google Pub/Sub, el sistema recibe una notificación al instante cuando llega un email nuevo.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-black bg-white font-mono text-xs font-black text-black">
                      2
                    </div>
                    <div>
                      <p className="font-sans text-sm font-black uppercase tracking-tight text-black">Pipeline de clasificación IA</p>
                      <p className="mt-0.5 font-mono text-[11px] text-black/60">
                        Reglas → Ollama (local) → Claude. Cada email se clasifica y se extrae información estructurada.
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
                  <p className="font-sans text-xs font-black uppercase tracking-tight text-black">Rate Limiter</p>
                  <p className="mt-0.5 font-mono text-[11px] text-black/60">10 llamadas/s a Claude API</p>
                </div>
                <div className="border border-black bg-white p-4">
                  <GitBranch className="h-5 w-5 text-black mb-2" />
                  <p className="font-sans text-xs font-black uppercase tracking-tight text-black">Circuit Breaker</p>
                  <p className="mt-0.5 font-mono text-[11px] text-black/60">Protección ante caídas de API</p>
                </div>
              </div>
            </div>
          )}
    </PromoterPage>
  )
}
