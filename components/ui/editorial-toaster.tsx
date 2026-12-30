"use client"

import { useEffect, useState } from "react"
import { TOAST_EVENT, type ToastDetail } from "@/lib/toast"

const DURATION_MS = 6000

/** Pinta los avisos de `lib/toast.ts` con el lenguaje editorial (borde negro, naranja = problema). */
export function EditorialToaster() {
  const [items, setItems] = useState<ToastDetail[]>([])

  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>()
    const onToast = (e: Event) => {
      const detail = (e as CustomEvent<ToastDetail>).detail
      setItems((prev) => [...prev.slice(-3), detail])
      const t = setTimeout(() => {
        setItems((prev) => prev.filter((i) => i.id !== detail.id))
        timers.delete(t)
      }, DURATION_MS)
      timers.add(t)
    }
    window.addEventListener(TOAST_EVENT, onToast)
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast)
      timers.forEach(clearTimeout)
    }
  }, [])

  if (items.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
    >
      {items.map((t) => (
        <div
          key={t.id}
          role={t.kind === "error" ? "alert" : "status"}
          className={`pointer-events-auto flex items-start justify-between gap-3 border-2 border-black bg-white px-4 py-3 ${
            t.kind === "error" ? "border-l-[6px] border-l-[#FF3B00]" : ""
          }`}
        >
          <p className="text-sm font-semibold leading-snug text-black">{t.message}</p>
          <button
            onClick={() => setItems((prev) => prev.filter((i) => i.id !== t.id))}
            className="shrink-0 font-mono text-xs font-bold uppercase tracking-widest text-black/60 hover:text-black"
          >
            <span aria-hidden>[ x ]</span>
            <span className="sr-only">Cerrar aviso</span>
          </button>
        </div>
      ))}
    </div>
  )
}
