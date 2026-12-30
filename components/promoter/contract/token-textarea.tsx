"use client"

import { useRef } from "react"
import { TOKENS } from "./tokens"

/** Área de texto con un desplegable para insertar datos del contrato donde está el cursor. */
export function TokenTextarea({
  value,
  onChange,
  label,
  rows = 4,
  placeholder,
  maxLength,
}: {
  value: string
  onChange: (v: string) => void
  label: string
  rows?: number
  placeholder?: string
  maxLength?: number
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  function insert(token: string) {
    const el = ref.current
    const start = el?.selectionStart ?? value.length
    const end = el?.selectionEnd ?? value.length
    const text = `[${token}]`
    onChange(value.slice(0, start) + text + value.slice(end))
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(start + text.length, start + text.length)
    })
  }

  return (
    <div className="space-y-1">
      <textarea
        ref={ref}
        aria-label={label}
        rows={rows}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-y border border-black bg-white px-3 py-2 text-sm text-black outline-none focus:bg-[#F4F1EA]"
      />
      <select
        aria-label={`Insertar un dato en: ${label}`}
        value=""
        onChange={(e) => { if (e.target.value) insert(e.target.value) }}
        className="border border-black/40 bg-white px-2 py-1 text-xs font-semibold text-black"
      >
        <option value="">+ Insertar dato…</option>
        {TOKENS.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
    </div>
  )
}
