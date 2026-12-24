"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet"
import { AuthModal } from "@/components/auth/auth-modal"
import { useLatePrefetch } from "@/hooks/use-late-prefetch"
import { useAuth } from "@/lib/auth-context"

type NavLink = { label: string; href: string }

export function Navbar() {
  const [authOpen, setAuthOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { isReady, isLoggedIn, role, logout } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  const prefetch = useLatePrefetch()

  function handleLogout() {
    logout()
    router.push("/")
  }

  const isHome = pathname === "/"
  const isPromoter = role === "promoter"
  const isAdmin = role === "admin"

  // Enlaces del menú móvil (Sheet). "Explora" y "Perfil" (rol user) se omiten
  // porque ya los cubre la barra inferior (components/navigation/mobile-tab-bar.tsx).
  const mobileMenuLinks: NavLink[] = isLoggedIn && isAdmin
    ? [{ label: "Panel Admin", href: "/admin/dashboard" }]
    : isLoggedIn && isPromoter
      ? [
          { label: "Perfil", href: "/promoter" },
          { label: "Creadores", href: "/creadores" },
          { label: "Riders", href: "/promoter/riders" },
          { label: "Contratos", href: "/promoter/contracts" },
          { label: "Emails", href: "/promoter/emails" },
          { label: "+ Nuevo evento", href: "/promoter/new-event" },
        ]
      : isLoggedIn
        ? [
            { label: "Diario", href: "/journal" },
            { label: "Listas", href: "/lists" },
            { label: "Inicio", href: "/feed" },
            { label: "Creadores", href: "/creadores" },
          ]
        : []

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 h-16 border-b border-gray-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 md:px-8">
          {/* Logo */}
          <Link
            href={isLoggedIn && isAdmin ? "/admin/dashboard" : isLoggedIn && isPromoter ? "/promoter" : "/"}
            prefetch={false}
            className="flex items-center gap-2 text-2xl font-black tracking-tighter text-black"
          >
            GresK
            {isLoggedIn && isPromoter && (
              <span className="rounded-full bg-black px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-white">
                Promotora
              </span>
            )}
            {isLoggedIn && isAdmin && (
              <span className="rounded-full bg-black px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-white">
                Admin
              </span>
            )}
          </Link>

          {/* Actions */}
          <div className="flex items-center gap-3">
            {!isHome && (
              <Button
                asChild
                className="rounded-full border border-gray-300 bg-white text-black text-sm font-semibold hover:bg-gray-50 hover:border-black shadow-none"
              >
                <Link href="/explora" prefetch={prefetch}>Explora</Link>
              </Button>
            )}

            {/* Desktop: fila completa de enlaces de rol, sin cambios respecto a antes */}
            <div className="hidden md:flex items-center gap-3">
              {isLoggedIn && isAdmin && (
                <Button
                  asChild
                  className="rounded-full bg-black text-white text-sm font-semibold hover:bg-gray-800"
                >
                  <Link href="/admin/dashboard">Panel Admin</Link>
                </Button>
              )}

              {isLoggedIn && isPromoter && (
                <>
                  <Button
                    asChild
                    className="rounded-full border border-gray-300 bg-white text-black text-sm font-semibold hover:bg-gray-50 hover:border-black shadow-none"
                  >
                    <Link href="/promoter">Perfil</Link>
                  </Button>
                  <Button
                    asChild
                    className="rounded-full border border-gray-300 bg-white text-black text-sm font-semibold hover:bg-gray-50 hover:border-black shadow-none"
                  >
                    <Link href="/creadores">Creadores</Link>
                  </Button>
                  <Button
                    asChild
                    className="rounded-full border border-gray-300 bg-white text-black text-sm font-semibold hover:bg-gray-50 hover:border-black shadow-none"
                  >
                    <Link href="/promoter/riders">Riders</Link>
                  </Button>
                  <Button
                    asChild
                    className="rounded-full border border-gray-300 bg-white text-black text-sm font-semibold hover:bg-gray-50 hover:border-black shadow-none"
                  >
                    <Link href="/promoter/contracts">Contratos</Link>
                  </Button>
                  <Button
                    asChild
                    className="rounded-full border border-gray-300 bg-white text-black text-sm font-semibold hover:bg-gray-50 hover:border-black shadow-none"
                  >
                    <Link href="/promoter/emails">Emails</Link>
                  </Button>
                  <Button
                    asChild
                    className="rounded-full bg-black text-white text-sm font-semibold hover:bg-gray-800"
                  >
                    <Link href="/promoter/new-event">+ Nuevo evento</Link>
                  </Button>
                </>
              )}

              {isLoggedIn && !isPromoter && !isAdmin && (
                <>
                  <Button
                    asChild
                    className="rounded-full border border-gray-300 bg-white text-black text-sm font-semibold hover:bg-gray-50 hover:border-black shadow-none"
                  >
                    <Link href="/journal">Diario</Link>
                  </Button>
                  <Button
                    asChild
                    className="rounded-full border border-gray-300 bg-white text-black text-sm font-semibold hover:bg-gray-50 hover:border-black shadow-none"
                  >
                    <Link href="/lists">Listas</Link>
                  </Button>
                  <Button
                    asChild
                    className="rounded-full border border-gray-300 bg-white text-black text-sm font-semibold hover:bg-gray-50 hover:border-black shadow-none"
                  >
                    <Link href="/feed">Inicio</Link>
                  </Button>
                  <Button
                    asChild
                    className="rounded-full border border-gray-300 bg-white text-black text-sm font-semibold hover:bg-gray-50 hover:border-black shadow-none"
                  >
                    <Link href="/creadores">Creadores</Link>
                  </Button>
                  <Button
                    asChild
                    className="rounded-full border border-gray-300 bg-white text-black text-sm font-semibold hover:bg-gray-50 hover:border-black shadow-none"
                  >
                    <Link href="/perfil">Perfil</Link>
                  </Button>
                </>
              )}

              {isReady && !isLoggedIn && (
                <Button
                  onClick={() => setAuthOpen(true)}
                  className="rounded-full bg-black text-white text-sm font-semibold hover:bg-gray-800"
                >
                  Entrar
                </Button>
              )}

              {isLoggedIn && (
                <Button
                  onClick={handleLogout}
                  variant="ghost"
                  className="rounded-full text-sm font-medium text-gray-600 hover:text-black"
                >
                  Salir
                </Button>
              )}
            </div>

            {/* Móvil: Login directo si es anónimo (ya cabe sin overflow), o menú hamburguesa si hay sesión */}
            <div className="flex md:hidden items-center gap-3">
              {isReady && !isLoggedIn && (
                <Button
                  onClick={() => setAuthOpen(true)}
                  className="rounded-full bg-black text-white text-sm font-semibold hover:bg-gray-800"
                >
                  Entrar
                </Button>
              )}

              {isLoggedIn && (
                <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                  <SheetTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Abrir menú"
                      className="text-black hover:bg-gray-100"
                    >
                      <Menu className="h-5 w-5" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="right" className="w-72 border-l border-gray-200 bg-white text-black sm:max-w-sm">
                    <SheetHeader>
                      <SheetTitle className="text-2xl font-black tracking-tighter text-black">GresK</SheetTitle>
                      <SheetDescription className="sr-only">Menú de navegación</SheetDescription>
                    </SheetHeader>
                    <nav className="flex flex-col gap-1 px-4 pb-6">
                      {mobileMenuLinks.map((item) => (
                        <SheetClose asChild key={item.href}>
                          <Link
                            href={item.href}
                            className="rounded-xl px-3 py-2.5 text-sm font-semibold text-black hover:bg-gray-50"
                          >
                            {item.label}
                          </Link>
                        </SheetClose>
                      ))}
                      <SheetClose asChild>
                        <button
                          onClick={handleLogout}
                          className="mt-2 rounded-xl border-t border-gray-100 px-3 py-2.5 pt-4 text-left text-sm font-medium text-gray-600 hover:text-black"
                        >
                          Salir
                        </button>
                      </SheetClose>
                    </nav>
                  </SheetContent>
                </Sheet>
              )}
            </div>
          </div>
        </div>
      </header>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  )
}
