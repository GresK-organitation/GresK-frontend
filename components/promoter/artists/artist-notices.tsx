import { Download } from "lucide-react"
import { EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"
import type { PromoterArtist } from "@/lib/api/types/artist"

/** La cartera no se ha podido cargar. Con la sesión caducada o de otro tipo de cuenta, reintentar no sirve. */
export function LoadError({ status, message, onRetry, onLogout }: {
  status: number | null
  message: string
  onRetry: () => void
  onLogout: () => void
}) {
  return (
    <div role="alert" className="border-2 border-[#FF3B00] bg-white px-6 py-10 text-center">
      {status === 401 || status === 403 ? (
        <>
          <p className="font-mono text-sm font-bold uppercase tracking-widest text-[#c42e00]">
            {status === 401 ? "Tu sesión ha caducado" : "Esta cuenta no es de promotora"}
          </p>
          <p className="mx-auto mt-2 max-w-sm font-mono text-xs text-black/60">
            {status === 401
              ? "Vuelve a iniciar sesión para ver tus artistas."
              : "Los artistas solo están disponibles para cuentas de promotora. Cierra sesión y entra con una cuenta de promotora."}
          </p>
          <button
            onClick={onLogout}
            className={`${EDITORIAL_BTN_INVERSE} mt-5`}
          >
            Cerrar sesión
          </button>
        </>
      ) : (
        <>
          <p className="font-mono text-sm font-bold uppercase tracking-widest text-[#c42e00]">
            No se pudieron cargar tus artistas
          </p>
          <p className="mx-auto mt-2 max-w-sm font-mono text-xs text-black/60">{message}</p>
          <button onClick={onRetry} className={`${EDITORIAL_BTN_INVERSE} mt-5`}>
            Reintentar
          </button>
        </>
      )}
    </div>
  )
}

export function SelectionBar({ count, onExport, onClear }: { count: number; onExport: () => void; onClear: () => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-2 border-black bg-black px-3 py-2 text-white">
      <p className="font-mono text-xs font-bold uppercase tracking-widest" aria-live="polite">
        {count}{" "}
        {count === 1 ? "seleccionado" : "seleccionados"}
      </p>
      <div className="flex items-center gap-2">
        <button
          onClick={onExport}
          className="flex items-center gap-1.5 border border-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest transition-colors hover:bg-white hover:text-black"
        >
          <Download className="h-3 w-3" />
          Exportar CSV
        </button>
        <button
          onClick={onClear}
          className="font-mono text-[11px] font-bold uppercase tracking-widest text-white/70 hover:text-[#FF3B00]"
        >
          Quitar selección
        </button>
      </div>
    </div>
  )
}

/** Avisos flotantes: deshacer un borrado y errores de una acción. */
export function ActionNotices({ pending, error, onUndo, onDismiss }: {
  pending: PromoterArtist[]
  error: string | null
  onUndo: (artist: PromoterArtist) => void
  onDismiss: () => void
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 flex-col gap-2"
    >
      {pending.map((a) => (
        <div
          key={a.id}
          className="flex items-center justify-between gap-4 border-2 border-black bg-black px-4 py-3 text-white"
        >
          <p className="min-w-0 truncate font-mono text-xs uppercase tracking-widest">
            <span className="font-bold">{a.name}</span> eliminado
          </p>
          <button
            onClick={() => onUndo(a)}
            className="shrink-0 font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00] hover:text-white"
          >
            Deshacer
          </button>
        </div>
      ))}
      {error && (
        <div className="flex items-start justify-between gap-4 border-2 border-[#FF3B00] bg-white px-4 py-3">
          <p className="font-mono text-xs text-[#c42e00]">{error}</p>
          <button
            onClick={onDismiss}
            className="shrink-0 font-mono text-xs font-bold text-black/60 hover:text-[#c42e00]"
          >
            <span aria-hidden>[ X ]</span>
            <span className="sr-only">Cerrar aviso</span>
          </button>
        </div>
      )}
    </div>
  )
}
