"use client"

import Image from "next/image"
import Link from "next/link"
import { getBranding } from "@/lib/api/contract"
import type { ContractLayout } from "@/lib/api/types/contract"
import { errorMessage, toast } from "@/lib/toast"
import { useLogo } from "./layout"
import { TokenTextarea } from "./token-textarea"

const FIELD = "w-full border border-black bg-white px-3 py-2 text-sm text-black outline-none focus:bg-[#F4F1EA]"

function Choice<T extends string>({ label, value, options, onChange }: {
  label: string
  value: T
  options: [T, string][]
  onChange: (v: T) => void
}) {
  return (
    <label className="block text-sm font-semibold text-black">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className={`mt-1 font-normal ${FIELD}`}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  )
}

/** Aspecto del documento: logo, color, título, introducción, pie y numeración. */
export function LayoutFields({ layout, onChange }: { layout: ContractLayout; onChange: (l: ContractLayout) => void }) {
  const logo = useLogo(layout.logoId)
  const set = (patch: Partial<ContractLayout>) => onChange({ ...layout, ...patch })

  async function applyBrand() {
    try {
      const brand = await getBranding()
      set({ logoId: brand.logoId, accentColor: brand.accentColor, footer: brand.footerText })
      toast.success("Marca aplicada")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo cargar tu marca"))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-sm text-black">
        {logo
          ? <Image src={logo} alt="Logo" width={160} height={40} className="h-10 w-auto max-w-40 object-contain" />
          : <span className="text-black/65">Sin logo.</span>}
        <button type="button" onClick={applyBrand} className="font-semibold underline underline-offset-4">Aplicar mi marca actual</button>
        <Link href="/promoter/contracts/company" className="font-semibold underline underline-offset-4">Cambiar logo y colores</Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Choice label="Posición del logo" value={layout.logoPosition} onChange={(logoPosition) => set({ logoPosition })}
          options={[["LEFT", "Izquierda"], ["CENTER", "Centro"], ["RIGHT", "Derecha"], ["NONE", "Sin logo"]]} />
        <Choice label="Tamaño del logo" value={layout.logoSize} onChange={(logoSize) => set({ logoSize })}
          options={[["SMALL", "Pequeño"], ["MEDIUM", "Mediano"], ["LARGE", "Grande"]]} />
        <label className="block text-sm font-semibold text-black">
          Color de títulos
          <input type="color" value={layout.accentColor} onChange={(e) => set({ accentColor: e.target.value.toUpperCase() })}
            className="mt-1 h-10 w-full border border-black bg-white p-1" />
        </label>
      </div>

      <label className="block text-sm font-semibold text-black">
        Título del documento
        <input value={layout.title ?? ""} maxLength={160} placeholder="Según el tipo de contrato"
          onChange={(e) => set({ title: e.target.value || null })} className={`mt-1 font-normal ${FIELD}`} />
      </label>
      <div>
        <p className="mb-1 text-sm font-semibold text-black">Texto de introducción</p>
        <TokenTextarea label="Texto de introducción" rows={3} maxLength={2000} value={layout.intro ?? ""}
          onChange={(intro) => set({ intro: intro || null })} placeholder="Opcional" />
      </div>
      <label className="block text-sm font-semibold text-black">
        Pie de página
        <input value={layout.footer ?? ""} maxLength={500} onChange={(e) => set({ footer: e.target.value || null })} className={`mt-1 font-normal ${FIELD}`} />
      </label>
      <label className="flex items-center gap-2 text-sm text-black">
        <input type="checkbox" checked={layout.pageNumbers} onChange={(e) => set({ pageNumbers: e.target.checked })} className="accent-black" />
        Numerar las páginas del PDF
      </label>
    </div>
  )
}
