"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Share } from "lucide-react"

/** Comparte con el menú del móvil o, si no lo hay, copia el enlace. */
export async function shareEvent(eventId: string, title: string, text?: string): Promise<"shared" | "copied" | "failed"> {
  const url = `${window.location.origin}/events/${eventId}`
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url })
      return "shared"
    }
    await navigator.clipboard.writeText(text ? `${text}\n${url}` : url)
    return "copied"
  } catch (error) {
    // Cerrar el menú de compartir no es un fallo.
    return error instanceof DOMException && error.name === "AbortError" ? "shared" : "failed"
  }
}

export function useShare(eventId: string, title: string, text?: string) {
  const [notice, setNotice] = useState<string | null>(null)
  async function share() {
    const result = await shareEvent(eventId, title, text)
    if (result === "shared") return
    setNotice(result === "copied" ? "Enlace copiado" : "No se pudo compartir")
    setTimeout(() => setNotice(null), 2500)
  }
  return { share, notice }
}

/** Fila superior de las dos fichas: volver y compartir. */
export function SheetTopBar({ eventId, title }: { eventId: string; title: string }) {
  const router = useRouter()
  const { share, notice } = useShare(eventId, title)

  return (
    <div className="flex min-h-14 items-center justify-between gap-3">
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? router.back() : router.push("/explora"))}
        className="min-h-11 font-mono text-xs font-bold uppercase tracking-widest hover:text-[#c42e00]"
      >
        [ &lt;- Volver ]
      </button>
      <div className="flex items-center gap-2">
        <span role="status" className="font-sans text-sm">{notice}</span>
        <button type="button" onClick={share} aria-label="Compartir" className="-mr-3 flex h-11 w-11 items-center justify-center hover:text-[#c42e00]">
          <Share className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}

export function SheetSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="border-b-2 border-black pb-2.5 font-sans text-[23px]! font-black! uppercase leading-[1.1]! tracking-tight text-black">
        {title}
      </h2>
      {children}
    </section>
  )
}

export const SHEET_BTN =
  "flex min-h-12 w-full items-center justify-center border-2 border-black bg-white px-4 text-center font-mono text-[13px] font-bold uppercase tracking-wider text-black transition-colors hover:bg-black hover:text-white disabled:opacity-60"
export const SHEET_BTN_INVERSE =
  "flex min-h-12 w-full items-center justify-center border-2 border-black bg-black px-4 text-center font-mono text-[13px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-60"
export const SHEET_LINK =
  "inline-flex min-h-11 items-center self-start font-mono text-xs font-bold uppercase tracking-wider text-black underline underline-offset-4 hover:text-[#c42e00]"
