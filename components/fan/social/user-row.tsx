"use client"

import Image from "next/image"
import Link from "next/link"
import { User } from "lucide-react"
import type { ReactNode } from "react"
import type { UserSummary } from "@/lib/api/types/social"

interface UserRowProps {
  user: UserSummary
  badge?: ReactNode
  action?: ReactNode
}

export function UserRow({ user, badge, action }: UserRowProps) {
  const qs = new URLSearchParams({ name: user.name })
  if (user.city) qs.set("city", user.city)
  if (user.avatarUrl) qs.set("avatarUrl", user.avatarUrl)

  return (
    <div className="flex items-center gap-3 border border-black bg-white p-3">
      <Link href={`/perfil/${user.id}?${qs.toString()}`} className="flex flex-1 items-center gap-3 overflow-hidden">
        <div className="relative h-11 w-11 shrink-0 overflow-hidden border border-black bg-[#F4F1EA]">
          {user.avatarUrl ? (
            <Image src={user.avatarUrl} alt={user.name} fill sizes="44px" className="object-cover grayscale" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <User className="h-5 w-5 text-black/60" />
            </div>
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate font-sans text-sm font-black uppercase text-black">{user.name}</p>
            {badge}
          </div>
          {user.city && <p className="truncate font-mono text-xs text-black/60">{user.city}</p>}
        </div>
      </Link>
      {action}
    </div>
  )
}
