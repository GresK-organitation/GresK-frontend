"use client"

import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE } from "@/components/ui/editorial"

/** Cabecera de una pestaña de la gira: título, para qué sirve y lo que se puede hacer. */
export function TabHead({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 max-w-2xl">
        <h2 className="text-xl! font-extrabold tracking-tight text-black">{title}</h2>
        <p className="mt-1 text-sm text-black/70">{description}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

/** Pie de un formulario: el error, si lo hay, y guardar o cancelar. */
export function FormFooter({ busy, error, label, onCancel, disabled = false }: {
  busy: boolean
  error: string | null
  label: string
  onCancel: () => void
  disabled?: boolean
}) {
  return (
    <>
      {error && <p role="alert" className="border border-[#FF3B00] bg-white px-4 py-3 text-sm font-semibold text-[#c42e00]">{error}</p>}
      <div className="flex flex-wrap gap-3 border-t border-black/20 pt-4">
        <button type="submit" disabled={busy || disabled} className={EDITORIAL_BTN_INVERSE}>{busy ? "Guardando…" : label}</button>
        <button type="button" onClick={onCancel} className={EDITORIAL_BTN}>Cancelar</button>
      </div>
    </>
  )
}

export const CHECKBOX = "h-5 w-5 shrink-0 accent-black"

/** Texto opcional de un formulario: vacío es `null`. */
export const orNull = (text: string) => text.trim() || null
