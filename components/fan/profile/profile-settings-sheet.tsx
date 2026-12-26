"use client"

import { X } from "lucide-react"
import { EDITORIAL_BTN } from "@/components/ui/editorial"
import { ProfileAccountPanel } from "@/components/fan/profile/profile-account-panel"

/**
 * Ajustes del perfil, abiertos desde `[ AJUSTES ]` en el cartel: editar nombre y géneros,
 * privacidad, accesos a seguidores y cerrar sesión. Sustituye a la pestaña "Cuenta" del reverso.
 */
export function ProfileSettingsSheet({
  isPrivate,
  privacySaving,
  pendingRequests,
  followers,
  following,
  onTogglePrivacy,
  onEditProfile,
  onEditGenres,
  onLogout,
  onClose,
}: {
  isPrivate: boolean
  privacySaving: boolean
  pendingRequests: number
  followers?: number
  following?: number
  onTogglePrivacy: (next: boolean) => void
  onEditProfile: () => void
  onEditGenres: () => void
  onLogout: () => void
  onClose: () => void
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:px-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-label="Ajustes del perfil" className="max-h-[90vh] w-full max-w-md overflow-y-auto border-2 border-black bg-[#F4F1EA]">
        <div className="flex items-center justify-between border-b-2 border-black bg-black px-5 py-3">
          <h2 className="font-sans text-lg font-black uppercase tracking-tight text-white">
            <span className="text-[#FF3B00]">{"//"}</span> Ajustes
          </h2>
          <button onClick={onClose} aria-label="Cerrar" className="text-white transition-colors hover:text-[#FF3B00]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-4 p-5">
          <div className="flex gap-3">
            <button onClick={onEditProfile} className={`${EDITORIAL_BTN} flex-1`}>
              [ Editar perfil ]
            </button>
            <button onClick={onEditGenres} className={`${EDITORIAL_BTN} flex-1`}>
              [ Géneros ]
            </button>
          </div>
          <ProfileAccountPanel
            isPrivate={isPrivate}
            privacySaving={privacySaving}
            pendingRequests={pendingRequests}
            followers={followers}
            following={following}
            onTogglePrivacy={onTogglePrivacy}
          />
          <button onClick={onLogout} className={`${EDITORIAL_BTN} min-h-11 w-full`}>
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  )
}
