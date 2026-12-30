"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, SkeletonBlock } from "@/components/ui/editorial"
import { getBranding, saveBranding, uploadBrandingLogo } from "@/lib/api/contract"
import type { Branding } from "@/lib/api/types/contract"
import { errorMessage, loadFailed, toast } from "@/lib/toast"

const MAX_LOGO_BYTES = 500 * 1024

/** Logo, color y pie de la promotora: se copian en cada contrato nuevo y el logo sale en el PDF del rider. */
export function BrandForm() {
  const [brand, setBrand] = useState<Branding | null>(null)
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  useEffect(() => {
    getBranding().then(setBrand).catch(loadFailed("tu marca"))
  }, [])

  async function run(action: () => Promise<Branding>, done: string) {
    setBusy(true)
    try {
      setBrand(await action())
      toast.success(done)
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo guardar tu marca"))
    } finally {
      setBusy(false)
    }
  }

  if (!brand) return <SkeletonBlock className="h-32" />

  const settings = { accentColor: brand.accentColor, footerText: brand.footerText }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {brand.logoDataUrl
          ? <Image src={brand.logoDataUrl} alt="Tu logo" width={224} height={64} className="h-16 w-auto max-w-56 object-contain" />
          : <span className="text-sm text-black/65">Todavía no hay logo.</span>}
        <input
          ref={file}
          type="file"
          accept="image/png,image/jpeg"
          className="hidden"
          onChange={(e) => {
            const chosen = e.target.files?.[0]
            e.target.value = ""
            if (!chosen) return
            if (chosen.size > MAX_LOGO_BYTES) return toast.error("El logo no puede pesar más de 500 KB")
            void run(() => uploadBrandingLogo(chosen), "Logo guardado")
          }}
        />
        <button type="button" onClick={() => file.current?.click()} disabled={busy} className={EDITORIAL_BTN}>
          {brand.logoId ? "Cambiar logo" : "Subir logo"}
        </button>
        {brand.logoId && (
          <button type="button" disabled={busy} className="text-sm font-semibold underline underline-offset-4"
            onClick={() => void run(() => saveBranding({ ...settings, removeLogo: true }), "Logo quitado")}>
            Quitar
          </button>
        )}
      </div>
      <p className="text-xs text-black/65">PNG o JPG, hasta 500 KB.</p>

      <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
        <label className="block text-sm font-semibold text-black">
          Color
          <input type="color" value={brand.accentColor} onChange={(e) => setBrand({ ...brand, accentColor: e.target.value.toUpperCase() })}
            className="mt-1 h-10 w-full border border-black bg-white p-1" />
        </label>
        <label className="block text-sm font-semibold text-black">
          Pie de página de tus contratos
          <input value={brand.footerText ?? ""} maxLength={500} placeholder="Razón social · NIF · web"
            onChange={(e) => setBrand({ ...brand, footerText: e.target.value || null })}
            className="mt-1 h-10 w-full border border-black bg-white px-3 text-sm font-normal" />
        </label>
      </div>
      <button type="button" disabled={busy} className={EDITORIAL_BTN_INVERSE}
        onClick={() => void run(() => saveBranding(settings), "Marca guardada")}>
        Guardar color y pie
      </button>
    </div>
  )
}
