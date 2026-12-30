"use client"

import Link from "next/link"
import { useAuth } from "@/lib/auth-context"

/** Promotoras y administración no tienen pestañas de fan: en estas pantallas, solo cómo volver a su panel. */
export function BackToPanel() {
  const { role } = useAuth()
  if (role !== "promoter" && role !== "admin") return null
  return (
    <div className="bg-black px-4">
      <Link
        href={role === "admin" ? "/admin/dashboard" : "/promoter"}
        className="inline-flex min-h-11 items-center font-mono text-xs font-bold uppercase tracking-widest text-white hover:text-[#FF3B00]"
      >
        [ &lt;- Volver al panel ]
      </Link>
    </div>
  )
}
