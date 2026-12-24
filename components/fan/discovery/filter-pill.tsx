"use client"

import { editorialTabClass } from "@/components/ui/editorial"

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
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${editorialTabClass(active)} shrink-0 whitespace-nowrap px-3! py-1.5! text-[11px]!`}
    >
      {children}
    </button>
  )
}
