"use client"

import { Music2, Sparkles, type LucideIcon } from "lucide-react"

interface EmptyStateProps {
  icon?: LucideIcon
  title?: string
  description?: string
  actionLabel?: string
  onConfigureClick?: () => void
}

export function EmptyState({
  icon: Icon = Music2,
  title = "Personaliza tu experiencia",
  description = "Cuéntanos qué géneros te gustan para mostrarte eventos y música que te encantarán",
  actionLabel = "Configura tus gustos",
  onConfigureClick,
}: EmptyStateProps) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-gray-200 bg-gray-50 py-12 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white">
        <Icon className="h-8 w-8 text-gray-400" />
      </div>
      <p className="mt-6 text-lg font-black text-black">{title}</p>
      <p className="mx-auto mt-2 max-w-sm px-6 text-sm font-medium text-gray-500">{description}</p>
      {onConfigureClick && (
        <button
          type="button"
          onClick={onConfigureClick}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-gray-800"
        >
          <Sparkles className="h-4 w-4" />
          {actionLabel}
        </button>
      )}
    </div>
  )
}
