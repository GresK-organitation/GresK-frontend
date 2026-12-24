"use client"

import { useState } from "react"
import Link from "next/link"
import { AuthModal } from "@/components/auth/auth-modal"
import { useAuth } from "@/lib/auth-context"

const LINK = "underline underline-offset-4 hover:text-[#c42e00]"

/** Lo único de la cabecera que depende de quién mira: entrar, o ir a su sitio y salir. */
export function LandingSession() {
  const { isReady, isLoggedIn, role, logout } = useAuth()
  const [authOpen, setAuthOpen] = useState(false)

  if (!isReady) return null
  if (isLoggedIn) {
    return (
      <>
        <Link href={role === "promoter" ? "/promoter" : role === "admin" ? "/admin/dashboard" : "/feed"} className={LINK}>
          {role === "promoter" ? "Ir al panel" : "Ir a la app"}
        </Link>
        <button type="button" onClick={logout} className={LINK}>Salir</button>
      </>
    )
  }
  return (
    <>
      <button type="button" onClick={() => setAuthOpen(true)} className={LINK}>Entrar</button>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  )
}
