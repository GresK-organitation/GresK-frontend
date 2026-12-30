"use client"

import { useState } from "react"
import { ChevronDown, Copy, Check } from "lucide-react"
import { editorialTabClass } from "@/components/ui/editorial"
import type { ArtistStatus, PromoterArtist } from "@/lib/api/types/artist"
import { shortDate } from "@/lib/promoter/artist-filters"
import { STATUS_META } from "./list-model"

/** Piezas que comparten la tabla, las tarjetas y la ficha de un artista. */

/** Estado editable: se ve como la etiqueta de siempre, pero es un desplegable. */
export function StatusSelect({
  artist,
  onChange,
}: {
  artist: PromoterArtist
  onChange: (status: ArtistStatus) => void
}) {
  const meta = STATUS_META[artist.status]
  return (
    <span className="relative inline-block">
      <select
        value={artist.status}
        onChange={(e) => onChange(e.target.value as ArtistStatus)}
        aria-label={`Estado de ${artist.name}`}
        className={`cursor-pointer appearance-none border py-1 pl-2 pr-6 font-mono text-[11px] font-bold uppercase tracking-widest outline-none focus-visible:outline-2 focus-visible:outline-[#FF3B00] ${meta.className}`}
      >
        {(Object.keys(STATUS_META) as ArtistStatus[]).map((s) => (
          <option key={s} value={s} className="bg-white text-black">
            {STATUS_META[s].label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2" />
    </span>
  )
}

/** Copia el email al portapapeles y confirma con un icono durante un instante. */
export function CopyEmailButton({ email, name }: { email: string; name: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle")

  async function copy() {
    try {
      await navigator.clipboard.writeText(email)
      setState("copied")
    } catch {
      setState("failed")
    }
    setTimeout(() => setState("idle"), 1800)
  }

  return (
    <button
      onClick={copy}
      aria-label={`Copiar email de ${name}`}
      title={state === "copied" ? "Email copiado" : state === "failed" ? "No se pudo copiar" : `Copiar ${email}`}
      className={`flex h-8 w-8 items-center justify-center border border-black transition-colors ${
        state === "copied"
          ? "bg-black text-white"
          : state === "failed"
            ? "border-[#FF3B00] text-[#c42e00]"
            : "bg-white text-black hover:bg-black hover:text-white"
      }`}
    >
      {state === "copied" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      <span className="sr-only" role="status">
        {state === "copied" ? "Email copiado" : state === "failed" ? "No se pudo copiar" : ""}
      </span>
    </button>
  )
}

/** Próximo bolo con la promotora: fecha y ciudad, con el nombre del evento debajo. */
export function NextGig({ artist }: { artist: PromoterArtist }) {
  const gig = artist.nextGig
  if (!gig) return <Dash />
  return (
    <div className="min-w-0">
      <p className="whitespace-nowrap font-mono text-xs font-bold uppercase tracking-widest text-black">
        {shortDate(gig.date)}
        {gig.city && <span className="font-normal text-black/60"> · {gig.city}</span>}
      </p>
      <p
        className="mt-0.5 max-w-[11rem] truncate font-mono text-[11px] uppercase tracking-widest text-black/65"
        title={gig.title}
      >
        {gig.kind === "BOOKING" ? "Contratación · " : ""}
        {gig.title}
      </p>
    </div>
  )
}

/** Pendientes del artista: documentos por caducar (naranja) y contratos sin firmar. */
export function PendingBadges({ artist, className = "" }: { artist: PromoterArtist; className?: string }) {
  const docs = artist.pendingDocAlerts ?? 0
  const contracts = artist.openContracts ?? 0
  if (docs === 0 && contracts === 0) return null
  return (
    <span className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {docs > 0 && (
        <span
          title={`${docs} ${docs === 1 ? "documento por caducar" : "documentos por caducar"}`}
          className="border border-[#FF3B00] px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]"
        >
          {docs} {docs === 1 ? "doc" : "docs"}
        </span>
      )}
      {contracts > 0 && (
        <span
          title={`${contracts} ${contracts === 1 ? "contrato sin firmar" : "contratos sin firmar"}`}
          className="border border-black px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black"
        >
          {contracts} {contracts === 1 ? "contrato" : "contratos"}
        </span>
      )}
    </span>
  )
}

export function Dash() {
  return <span className="font-mono text-xs text-black/55" aria-label="Sin dato">—</span>
}

export function IconLink({
  href,
  label,
  children,
}: {
  href: string
  label: string
  children: React.ReactNode
}) {
  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      className="flex h-8 w-8 items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
    >
      {children}
    </a>
  )
}

export function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button onClick={onClick} aria-pressed={active} className={editorialTabClass(active)}>
      {children}
    </button>
  )
}
