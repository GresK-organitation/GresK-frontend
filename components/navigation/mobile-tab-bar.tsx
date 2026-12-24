"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, Compass, Ticket, User } from "lucide-react"
import { useLatePrefetch } from "@/hooks/use-late-prefetch"
import { useAuth } from "@/lib/auth-context"

const TAB_ITEMS = [
  { label: "Inicio", href: "/feed", icon: Home, matchPrefixes: ["/feed"] },
  {
    label: "Explora",
    href: "/explora",
    icon: Compass,
    matchPrefixes: ["/explora", "/descubre", "/tendencias", "/tastemakers"],
  },
  { label: "Mi Noche", href: "/my-tickets", icon: Ticket, matchPrefixes: ["/my-tickets"] },
  { label: "Perfil", href: "/perfil", icon: User, matchPrefixes: ["/perfil"] },
]

function isItemActive(pathname: string, matchPrefixes: string[]): boolean {
  return matchPrefixes.some((p) => pathname === p || pathname.startsWith(p + "/"))
}

/** La barra solo sale a usuarios con sesión en rutas de consumidor (y solo en móvil). */
export function useTabBarVisible(): boolean {
  const { isLoggedIn, role } = useAuth()
  const pathname = usePathname()
  return isLoggedIn && role === "user" && TAB_ITEMS.some((item) => isItemActive(pathname, item.matchPrefixes))
}

export function MobileTabBar() {
  const pathname = usePathname()
  const visible = useTabBarVisible()
  const prefetch = useLatePrefetch()
  if (!visible) return null

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex md:hidden border-t border-gray-200 bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
      {TAB_ITEMS.map((item) => {
        const active = isItemActive(pathname, item.matchPrefixes)
        return (
          <Link
            key={item.label}
            href={item.href}
            prefetch={prefetch}
            onClick={(e) => {
              // Tocar la pestaña en la que ya estás vuelve arriba.
              if (pathname !== item.href) return
              e.preventDefault()
              window.scrollTo({ top: 0, behavior: "smooth" })
            }}
            className="flex flex-1 flex-col items-center justify-center gap-1 py-2.5"
          >
            <item.icon className={`h-5 w-5 ${active ? "text-black" : "text-gray-500"}`} strokeWidth={active ? 2.5 : 2} />
            <span className={`text-[10px] font-bold ${active ? "text-black" : "text-gray-500"}`}>
              {item.label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
