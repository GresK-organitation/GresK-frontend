"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { CalendarClock, CheckCircle2, Unlink, Loader2, RefreshCw, AlertTriangle } from "lucide-react"
import { getCalendarAccounts, getCalendarAuthUrl, syncCalendarNow, disconnectCalendarAccount } from "@/lib/api/agenda"
import type { CalendarAccountResponse, CalendarProvider } from "@/lib/api/types/agenda"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialPageTitle,
  PromoterPage,
  SkeletonBlock,
} from "@/components/ui/editorial"
import { toast } from "@/lib/toast"

// Al volver de Google o de Microsoft, el backend redirige aquí con ?connected=true&provider=… o con ?error=CÓDIGO.
const CONNECT_ERRORS: Record<string, string> = {
  CALENDAR_ACCESS_DENIED: "No has dado permiso para usar el calendario",
  CALENDAR_ACCOUNT_ALREADY_CONNECTED: "Ya tenías conectado un calendario de ese proveedor",
  INVALID_OAUTH_STATE: "La conexión ha caducado. Vuelve a empezar",
}
const CONNECT_FAILED = "No se ha podido conectar el calendario. Prueba dentro de un rato"

const PROVIDERS: { id: CalendarProvider; label: string }[] = [
  { id: "google", label: "Google Calendar" },
  { id: "outlook", label: "Outlook" },
]

export default function IntegrationsPage() {
  return (
    <Suspense>
      <IntegrationsContent />
    </Suspense>
  )
}

function IntegrationsContent() {
  const searchParams = useSearchParams()

  const [accounts, setAccounts] = useState<CalendarAccountResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [connectingProvider, setConnectingProvider] = useState<CalendarProvider | null>(null)
  const [syncingId, setSyncingId] = useState<string | null>(null)
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const connectError = searchParams.get("error")

  useEffect(() => {
    load()

    if (searchParams.get("connected") === "true") {
      setSuccessMsg("Calendario conectado correctamente")
      setTimeout(() => setSuccessMsg(null), 4000)
    }
  }, [searchParams])

  async function load() {
    try {
      const data = await getCalendarAccounts()
      setAccounts(data.filter((a) => a.status !== "DISCONNECTED"))
    } catch (e) {
      setAccounts([])
      toast.error(e instanceof Error ? e.message : "No se han podido cargar tus calendarios")
    } finally {
      setLoading(false)
    }
  }

  async function handleConnect(provider: CalendarProvider) {
    setConnectingProvider(provider)
    try {
      const url = await getCalendarAuthUrl(provider)
      window.location.href = url
    } catch (e) {
      toast.error(e instanceof Error ? e.message : CONNECT_FAILED)
      setConnectingProvider(null)
    }
  }

  async function handleSyncNow(id: string) {
    setSyncingId(id)
    try {
      await syncCalendarNow(id)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se ha podido sincronizar")
    } finally {
      // Haya ido bien o mal, el estado y el último error de la cuenta han cambiado.
      await load()
      setSyncingId(null)
    }
  }

  async function handleDisconnect(id: string) {
    setDisconnectingId(id)
    try {
      await disconnectCalendarAccount(id)
      setAccounts((prev) => prev.filter((a) => a.id !== id))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se ha podido desconectar")
    } finally {
      setDisconnectingId(null)
    }
  }

  const connectedProviders = new Set(accounts.map((a) => a.provider))

  return (
    <PromoterPage>
        <EditorialPageTitle eyebrow="Configuración" title="Integraciones" />
        <p className="-mt-4 mb-8 font-mono text-xs text-black/60 sm:-mt-6">
          Sincroniza tu agenda de calendario con Google o Outlook
        </p>

        {successMsg && (
          <div className="mb-6 flex items-center gap-2 border border-black bg-black px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-white">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {successMsg}
          </div>
        )}

        {connectError && (
          <div className="mb-6 flex items-center gap-2 border border-[#FF3B00] bg-white px-4 py-3 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {CONNECT_ERRORS[connectError] ?? CONNECT_FAILED}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            <SkeletonBlock className="h-36" />
            <SkeletonBlock className="h-36" />
          </div>
        ) : (
          <div className="space-y-4">
            {accounts.map((account) => (
              <div key={account.id} className={`p-6 ${EDITORIAL_CARD}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className={`border border-black p-3 ${account.status === "CONNECTED" ? "bg-black" : "bg-white"}`}>
                      <CalendarClock className={`h-5 w-5 ${account.status === "CONNECTED" ? "text-white" : "text-black/60"}`} />
                    </div>
                    <div>
                      <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">{PROVIDERS.find((p) => p.id === account.provider)?.label}</h2>
                      <p className="mt-0.5 font-mono text-xs text-black/60">
                        {account.externalAccountEmail ?? "Cuenta conectada"}
                      </p>
                    </div>
                  </div>
                  {account.status === "CONNECTED" && (
                    <div className="flex shrink-0 items-center gap-1.5 border border-black bg-white px-3 py-1.5">
                      <span className="h-1.5 w-1.5 bg-black" />
                      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black">Activo</span>
                    </div>
                  )}
                </div>

                {(account.status === "ERROR" || account.status === "TOKEN_EXPIRED") && (
                  <div className="mt-4 flex items-start gap-2 border border-[#FF3B00] bg-white p-3 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    {account.lastError ?? "La conexión falló o el token expiró"}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-2">
                  {account.status !== "TOKEN_EXPIRED" ? (
                    <button
                      onClick={() => handleSyncNow(account.id)}
                      disabled={syncingId === account.id}
                      className={EDITORIAL_BTN}
                    >
                      {syncingId === account.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                      Sincronizar ahora
                    </button>
                  ) : (
                    <button
                      onClick={() => handleConnect(account.provider)}
                      disabled={connectingProvider === account.provider}
                      className={EDITORIAL_BTN_INVERSE}
                    >
                      {connectingProvider === account.provider ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                      Reconectar
                    </button>
                  )}
                  <button
                    onClick={() => handleDisconnect(account.id)}
                    disabled={disconnectingId === account.id}
                    className={`${EDITORIAL_BTN} hover:bg-[#FF3B00] hover:text-black`}
                  >
                    {disconnectingId === account.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Unlink className="h-4 w-4" />
                    )}
                    Desconectar
                  </button>
                </div>
              </div>
            ))}

            {PROVIDERS.filter((p) => !connectedProviders.has(p.id)).map((p) => (
              <div key={p.id} className={`border-dashed p-6 ${EDITORIAL_CARD}`}>
                <div className="flex items-start gap-4">
                  <div className="border border-black bg-white p-3">
                    <CalendarClock className="h-5 w-5 text-black/60" />
                  </div>
                  <div>
                    <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">{p.label}</h2>
                    <p className="mt-0.5 font-mono text-xs text-black/60">
                      Conecta tu cuenta para sincronizar tu agenda
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleConnect(p.id)}
                  disabled={connectingProvider === p.id}
                  className={`mt-5 ${EDITORIAL_BTN_INVERSE}`}
                >
                  {connectingProvider === p.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CalendarClock className="h-4 w-4" />
                  )}
                  Conectar con {p.label.toUpperCase()}
                </button>
              </div>
            ))}
          </div>
        )}
    </PromoterPage>
  )
}
