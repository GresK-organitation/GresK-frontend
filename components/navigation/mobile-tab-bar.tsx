"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { AuthModal } from "@/components/auth/auth-modal"
import { ExploreIcon, HomeIcon, NightIcon, ProfileIcon } from "@/components/navigation/tab-icons"
import { useLatePrefetch } from "@/hooks/use-late-prefetch"
import { useAuth } from "@/lib/auth-context"

const TAB_ITEMS = [
  { label: "Inicio", href: "/feed", icon: HomeIcon, matchPrefixes: ["/feed"] },
  {
    label: "Explora",
    href: "/explora",
    icon: ExploreIcon,
    matchPrefixes: ["/explora", "/descubre", "/buscar", "/tendencias", "/tastemakers"],
  },
  { label: "Mi Noche", href: "/my-tickets", icon: NightIcon, matchPrefixes: ["/my-tickets", "/last-minute"] },
  {
    label: "Perfil",
    href: "/perfil",
    icon: ProfileIcon,
    matchPrefixes: ["/perfil", "/my-events", "/journal", "/lists", "/creadores"],
  },
]

/** Formularios con su propia barra de «Continuar» abajo: ahí no caben dos. */
const HIDDEN_ON = ["/journal/new", "/journal/import"]

const isUnder = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(prefix + "/")

/** Es la única navegación del fan. Promotoras y administración tienen su propio panel (`BackToPanel`). */
export function useTabBarVisible(): boolean {
  const { role } = useAuth()
  const pathname = usePathname()
  return role !== "promoter" && role !== "admin" && !HIDDEN_ON.some((p) => isUnder(pathname, p))
}

export function MobileTabBar() {
  const pathname = usePathname()
  const visible = useTabBarVisible()
  const prefetch = useLatePrefetch()
  const { isReady, isLoggedIn } = useAuth()
  const [authOpen, setAuthOpen] = useState(false)
  if (!visible) return null

  const anonymous = isReady && !isLoggedIn
  const activeIndex = TAB_ITEMS.findIndex((item) => item.matchPrefixes.some((p) => isUnder(pathname, p)))
  const cell =
    "relative flex h-16 flex-col items-center justify-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors focus-visible:-outline-offset-4"

  return (
    <>
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-black bg-black pb-[env(safe-area-inset-bottom)]"
      >
        <div className="relative mx-auto grid max-w-md grid-cols-4">
          {/* Un solo bloque naranja que se desliza hasta la pestaña activa. */}
          {activeIndex >= 0 && (
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 w-1/4 bg-[#FF3B00] transition-transform duration-300 ease-out"
              style={{ transform: `translateX(${activeIndex * 100}%)` }}
            />
          )}
          {TAB_ITEMS.map((item, i) => {
            const active = i === activeIndex
            const tone = active ? "text-black" : "text-white/75 hover:text-white"

            // Sin sesión solo se puede explorar: lo demás invita a entrar.
            if (anonymous && item.href !== "/explora") {
              return (
                <button key={item.href} type="button" onClick={() => setAuthOpen(true)} className={`${cell} ${tone}`}>
                  <item.icon active={active} />
                  {item.href === "/perfil" ? "Entrar" : item.label}
                </button>
              )
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={prefetch}
                aria-current={active ? "page" : undefined}
                onClick={(e) => {
                  // Tocar la pestaña en la que ya estás vuelve arriba.
                  if (pathname !== item.href) return
                  e.preventDefault()
                  window.scrollTo({ top: 0, behavior: "smooth" })
                }}
                className={`${cell} ${tone}`}
              >
                <item.icon active={active} />
                {item.label}
              </Link>
            )
          })}
        </div>
      </nav>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  )
}
