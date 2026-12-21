"use client"

import { useEffect, useRef, useState } from "react"
import { Camera, X } from "lucide-react"

export const MAX_CONCERT_PHOTOS = 10
/** Límite del backend para cada archivo. */
const MAX_BYTES = 25 * 1024 * 1024

/** Selector de fotos del concierto con el lenguaje editorial; los botones funcionan al tacto. */
export function ConcertPhotos({ files, onChange, shared, onSharedChange, disabled, lockShared }: {
  files: File[]
  onChange: (files: File[]) => void
  shared: boolean
  onSharedChange: (shared: boolean) => void
  disabled?: boolean
  /** La entrada ya está creada: la visibilidad no se puede cambiar desde aquí. */
  lockShared?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const [previews, setPreviews] = useState<string[]>([])
  const [tooBig, setTooBig] = useState(0)

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f))
    // Las URL son un recurso externo: se crean y se liberan a la vez que cambian los archivos.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviews(urls)
    return () => urls.forEach((u) => URL.revokeObjectURL(u))
  }, [files])

  function add(list: FileList | null) {
    const picked = Array.from(list ?? []).filter((f) => f.type.startsWith("image/"))
    const fitting = picked.filter((f) => f.size <= MAX_BYTES)
    setTooBig(picked.length - fitting.length)
    onChange([...files, ...fitting].slice(0, MAX_CONCERT_PHOTOS))
    if (input.current) input.current.value = ""
  }

  return (
    <div className="border border-black bg-white p-4">
      <input ref={input} type="file" accept="image/*" multiple onChange={(e) => add(e.target.files)} className="hidden" />

      {previews.length > 0 && (
        <ul className="mb-3 grid grid-cols-3 gap-2">
          {previews.map((src, i) => (
            <li key={src} className="relative aspect-square overflow-hidden border border-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Foto ${i + 1}`} className="h-full w-full object-cover grayscale" />
              <button
                type="button"
                onClick={() => onChange(files.filter((_, n) => n !== i))}
                disabled={disabled}
                aria-label={`Quitar foto ${i + 1}`}
                className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center bg-black text-white"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={disabled || files.length >= MAX_CONCERT_PHOTOS}
        className="flex min-h-12 w-full items-center justify-center gap-2 border-2 border-dashed border-black font-mono text-xs font-bold uppercase tracking-widest text-black disabled:opacity-40"
      >
        <Camera className="h-4 w-4" aria-hidden />
        {files.length === 0 ? "Elegir fotos" : `Añadir más (${files.length}/${MAX_CONCERT_PHOTOS})`}
      </button>
      {tooBig > 0 && (
        <p role="alert" className="mt-2 font-sans text-sm text-black">
          {tooBig === 1 ? "Una foto pesa" : `${tooBig} fotos pesan`} más de 25 MB y no se ha añadido.
        </p>
      )}

      {files.length > 0 && (
        <label className="mt-3 flex min-h-11 items-start gap-3 border-t border-black pt-3">
          <input type="checkbox" checked={shared} disabled={disabled || lockShared} onChange={(e) => onSharedChange(e.target.checked)} className="mt-0.5 h-5 w-5 accent-black" />
          <span className="font-sans text-sm text-black">
            <strong>Que las vean mis seguidores.</strong>{" "}
            <span className="text-black/70">Sin marcar, se guardan solo para ti en tu diario.</span>
          </span>
        </label>
      )}
    </div>
  )
}
