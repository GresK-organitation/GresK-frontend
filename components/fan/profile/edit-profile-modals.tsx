"use client"

import { X } from "lucide-react"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_INPUT } from "@/components/ui/editorial"

function ModalFrame({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-sm border-2 border-black bg-[#F4F1EA]">
        <div className="flex items-center justify-between border-b-2 border-black bg-black px-5 py-3">
          <h2 className="font-sans text-lg font-black uppercase tracking-tight text-white">{title}</h2>
          <button onClick={onClose} aria-label="Cerrar" className="text-white transition-colors hover:text-[#FF3B00]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

function ModalActions({
  onCancel,
  onSave,
  saving,
  error,
  disabled,
}: {
  onCancel: () => void
  onSave: () => void
  saving: boolean
  error: string | null
  disabled: boolean
}) {
  return (
    <>
      {error && <p role="alert" className="mt-4 font-mono text-[11px] font-bold text-[#c42e00]">{error}</p>}
      <div className="mt-6 flex gap-3">
        <button onClick={onCancel} className={`${EDITORIAL_BTN} flex-1`}>
          Cancelar
        </button>
        <button onClick={onSave} disabled={saving || disabled} className={`${EDITORIAL_BTN_INVERSE} flex-1`}>
          {saving ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </>
  )
}

export function EditProfileModal({
  name,
  city,
  isPrivate,
  saving,
  error,
  privacySaving,
  onNameChange,
  onCityChange,
  onTogglePrivacy,
  onSave,
  onClose,
}: {
  name: string
  city: string
  isPrivate: boolean
  saving: boolean
  error: string | null
  privacySaving: boolean
  onNameChange: (v: string) => void
  onCityChange: (v: string) => void
  onTogglePrivacy: (next: boolean) => void
  onSave: () => void
  onClose: () => void
}) {
  const labelClass = "mb-1 block font-mono text-[10px] font-bold uppercase tracking-widest text-black/60"
  return (
    <ModalFrame title="Editar perfil" onClose={onClose}>
      <div className="space-y-4">
        <label className="block">
          <span className={labelClass}>Nombre</span>
          <input type="text" value={name} onChange={(e) => onNameChange(e.target.value)} className={EDITORIAL_INPUT} />
        </label>
        <label className="block">
          <span className={labelClass}>Ciudad</span>
          <input type="text" value={city} onChange={(e) => onCityChange(e.target.value)} className={EDITORIAL_INPUT} />
        </label>
        <div className="flex items-center justify-between gap-3 border border-black bg-white px-4 py-3">
          <div>
            <p className="font-sans text-sm font-black uppercase text-black">Cuenta privada</p>
            <p className="mt-0.5 font-mono text-[11px] text-black/60">
              Solo los seguidores que aceptes verán tu lista de seguidores/seguidos.
            </p>
          </div>
          <button
            aria-label="Cuenta privada"
            onClick={() => onTogglePrivacy(!isPrivate)}
            disabled={privacySaving}
            role="switch"
            aria-checked={isPrivate}
            className={`relative h-6 w-11 shrink-0 border border-black transition-colors disabled:opacity-50 ${
              isPrivate ? "bg-[#FF3B00]" : "bg-white"
            }`}
          >
            <span
              className={`absolute top-0.5 h-4 w-4 bg-black transition-transform ${
                isPrivate ? "translate-x-[22px]" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>
      </div>
      <ModalActions onCancel={onClose} onSave={onSave} saving={saving} error={error} disabled={!name.trim() || !city.trim()} />
    </ModalFrame>
  )
}

export function EditGenresModal({
  allGenres,
  selected,
  saving,
  error,
  onToggle,
  onSave,
  onClose,
}: {
  allGenres: string[]
  selected: string[]
  saving: boolean
  error: string | null
  onToggle: (g: string) => void
  onSave: () => void
  onClose: () => void
}) {
  return (
    <ModalFrame title="Géneros favoritos" onClose={onClose}>
      <div className="flex flex-wrap gap-2">
        {allGenres.map((g) => (
          <button
            key={g}
            onClick={() => onToggle(g)}
            className={`border border-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest transition-colors ${
              selected.includes(g) ? "bg-black text-white" : "bg-white text-black hover:bg-black hover:text-white"
            }`}
          >
            {g}
          </button>
        ))}
      </div>
      <ModalActions onCancel={onClose} onSave={onSave} saving={saving} error={error} disabled={selected.length === 0} />
    </ModalFrame>
  )
}
