"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  LayoutDashboard,
  Bus,
  CalendarDays,
  CalendarClock,
  Mic2,
  FileText,
  Mail,
  Euro,
  Link2,
  Plus,
  LogOut,
  ChevronDown,
  Rocket,
  Building2,
  QrCode,
  Flame,
  ListTodo,
  Inbox,
  Keyboard,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/lib/auth-context"
import { SHOW_DRAFT_STORAGE_KEY } from "@/lib/api/show"
import { SESSION_EXPIRED_EVENT } from "@/lib/api/client"
import { getUnassigned, UNASSIGNED_CHANGED_EVENT } from "@/lib/api/overview"
import { toast } from "@/lib/toast"
import { CommandPaletteButton } from "@/components/promoter/command-palette-button"
import { PromoterCommands } from "@/components/promoter/promoter-commands"
import { ModalA11y } from "@/components/ui/modal-a11y"
import { usePromoterCommands } from "@/components/promoter/command-palette"

interface NavItem {
  label: string
  href: string
  icon: LucideIcon
  exact?: boolean
  /** Rutas hermanas que también marcan este ítem como activo (fichas de detalle, subsecciones). */
  matchPrefixes?: string[]
}

interface NavGroup {
  /** Etiqueta de grupo (metadato); el primer grupo, "Inicio", va sin etiqueta. */
  label?: string
  items: NavItem[]
}

/**
 * Navegación por tareas, no por módulos: Inicio · Producir · Gente · Papeleo · Dinero.
 * Integraciones y la sesión viven en el menú de cuenta (arriba a la derecha).
 */
const NAV_GROUPS: NavGroup[] = [
  {
    items: [{ label: "Inicio", href: "/promoter", icon: LayoutDashboard, exact: true }],
  },
  {
    label: "Producir",
    items: [
      {
        label: "Producciones",
        href: "/promoter/productions",
        icon: Rocket,
        // Las fichas de detalle de show y de evento siguen viviendo en sus rutas originales.
        matchPrefixes: ["/promoter/shows", "/promoter/events", "/promoter/new-event"],
      },
      { label: "Reservas de fecha", href: "/promoter/bookings", icon: CalendarClock },
      { label: "Calendario", href: "/promoter#calendario", icon: CalendarDays, exact: true },
      // El equipo comparte ítem con las giras; la subnavegación está en SectionTabs.
      { label: "Giras", href: "/promoter/tours", icon: Bus, matchPrefixes: ["/promoter/crew"] },
      { label: "Modo evento", href: "/promoter/scan", icon: QrCode },
    ],
  },
  {
    label: "Gente",
    items: [
      { label: "Artistas", href: "/promoter/artists", icon: Mic2 },
      // Salas y proveedores comparten ítem; la subnavegación está en SectionTabs.
      { label: "Directorio", href: "/promoter/venues", icon: Building2, matchPrefixes: ["/promoter/suppliers"] },
      { label: "Bring Them", href: "/promoter/bring-them", icon: Flame },
    ],
  },
  {
    label: "Papeleo",
    items: [
      { label: "Contratos", href: "/promoter/contracts", icon: FileText },
      { label: "Riders", href: "/promoter/riders", icon: SlidersHorizontal },
      { label: "Emails", href: "/promoter/emails", icon: Mail },
      { label: "Sin asignar", href: "/promoter/unassigned", icon: Inbox },
    ],
  },
  {
    label: "Dinero",
    items: [{ label: "Finanzas", href: "/promoter/finance", icon: Euro }],
  },
]

function isItemActive(pathname: string, href: string, exact: boolean, matchPrefixes?: string[]): boolean {
  // Los accesos a un ancla del dashboard (p. ej. Calendario) no se marcan: ya está activo "Inicio".
  if (href.includes("#")) return false
  const routePart = href.split("#")[0]
  if (exact) return pathname === routePart
  if (pathname === routePart || pathname.startsWith(routePart + "/")) return true
  return matchPrefixes?.some((p) => pathname === p || pathname.startsWith(p + "/")) ?? false
}

export function PromoterShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [unassigned, setUnassigned] = useState<number | null>(null)

  // Contador de "Sin asignar" para el menú; se refresca al cambiar de página y, si falla, simplemente no se muestra.
  useEffect(() => {
    if (pathname === "/promoter/pending") return
    let cancelled = false
    const refresh = () =>
      getUnassigned()
        .then((q) => { if (!cancelled) setUnassigned(q.emailCount + q.contractCount) })
        .catch(() => { if (!cancelled) setUnassigned(null) })
    void refresh()
    // Las pantallas que asignan o desvinculan avisan para que el contador no se quede viejo.
    window.addEventListener(UNASSIGNED_CHANGED_EVENT, refresh)
    return () => {
      cancelled = true
      window.removeEventListener(UNASSIGNED_CHANGED_EVENT, refresh)
    }
  }, [pathname])

  // La cuenta pendiente de aprobación no ve navegación funcional todavía.
  if (pathname === "/promoter/pending") {
    return <>{children}</>
  }

  return (
    <PromoterCommands>
    <ModalA11y />
    <a
      href="#contenido"
      className="sr-only fixed left-3 top-3 z-[100] border-2 border-black bg-white px-4 py-2 text-sm font-bold text-black focus:not-sr-only"
    >
      Saltar al contenido
    </a>
    <SidebarProvider data-promoter-ui>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <Link href="/promoter" className="flex items-center gap-2 px-2 py-1.5">
            <span className="text-xl font-black tracking-tighter text-white group-data-[collapsible=icon]:hidden">
              GresK
            </span>
            <span className="hidden text-xl font-black tracking-tighter text-white group-data-[collapsible=icon]:inline">
              G
            </span>
            <span className="border border-white/40 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white group-data-[collapsible=icon]:hidden">
              Promotora
            </span>
          </Link>
        </SidebarHeader>

        <SidebarContent>
          {NAV_GROUPS.map((group, i) => (
            <SidebarGroup key={group.label ?? `g${i}`}>
              {group.label && (
                <SidebarGroupLabel className="h-6 rounded-none px-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white/60">
                  {group.label}
                </SidebarGroupLabel>
              )}
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => {
                    const active = isItemActive(pathname, item.href, item.exact ?? false, item.matchPrefixes)
                    return (
                      <SidebarMenuItem key={item.label}>
                        <SidebarMenuButton
                          asChild
                          isActive={active}
                          tooltip={item.label}
                          className="rounded-none text-sm font-semibold hover:bg-white/15 hover:text-white data-[active=true]:bg-white data-[active=true]:font-bold data-[active=true]:text-black"
                        >
                          <Link href={item.href}>
                            <item.icon />
                            <span>{item.label}</span>
                            {item.href === "/promoter/unassigned" && unassigned !== null && unassigned > 0 && (
                              <span className="ml-auto bg-[#FF3B00] px-1.5 py-0.5 font-mono text-[11px] font-bold leading-none text-black group-data-[collapsible=icon]:hidden">
                                {unassigned}
                              </span>
                            )}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
      </Sidebar>

      <SidebarInset className="min-w-0 bg-[#F4F1EA]">
        <PromoterTopBar />
        {children}
      </SidebarInset>
    </SidebarProvider>
    </PromoterCommands>
  )
}

/** Lo que se puede crear desde cualquier pantalla. */
const CREATE_ITEMS: { label: string; href: string; icon: LucideIcon; resetDraft?: boolean }[] = [
  { label: "Nueva producción", href: "/promoter/new-event?new=1", icon: Rocket, resetDraft: true },
  { label: "Nuevo contrato", href: "/promoter/contracts/new", icon: FileText },
  { label: "Nuevo rider", href: "/promoter/riders/new?new=1", icon: SlidersHorizontal },
  { label: "Nueva gira", href: "/promoter/tours/new", icon: Bus },
  { label: "Nueva tarea", href: "/promoter?nueva-tarea=1", icon: ListTodo },
  { label: "Nuevo artista", href: "/promoter/artists/new", icon: Mic2 },
]

function PromoterTopBar() {
  const { logout } = useAuth()
  const { openHelp } = usePromoterCommands()
  const router = useRouter()

  function handleLogout() {
    logout()
    router.push("/")
  }

  // Sesión caducada: avisar una vez, cerrar sesión y volver a la portada para iniciar sesión de nuevo.
  useEffect(() => {
    const onExpired = () => {
      toast.error("Tu sesión ha caducado. Vuelve a iniciar sesión.")
      logout()
      router.push("/")
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  }, [logout, router])

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b-2 border-black bg-[#F4F1EA] px-4">
      <SidebarTrigger className="rounded-none hover:bg-black hover:text-white" />

      <CommandPaletteButton />

      <div className="ml-auto flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="editorial-btn-inverse inline-flex items-center gap-1.5 border-2 border-black bg-black px-3 py-1.5 text-sm font-semibold text-white transition-colors">
              <Plus className="h-4 w-4" />
              <span>Crear</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52 rounded-none border-2 border-black">
            <DropdownMenuLabel className="font-mono text-[11px] uppercase tracking-widest text-black/60">
              Crear
            </DropdownMenuLabel>
            {CREATE_ITEMS.map((item) => (
              <DropdownMenuItem key={item.label} asChild className="rounded-none text-sm font-semibold">
                <Link
                  href={item.href}
                  onClick={() => {
                    if (!item.resetDraft) return
                    try { localStorage.removeItem(SHOW_DRAFT_STORAGE_KEY) } catch { /* localStorage no disponible */ }
                  }}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              aria-label="Mi cuenta"
              className="flex items-center gap-2 border border-black bg-white px-2 py-1 transition-colors hover:bg-black hover:text-white"
            >
              <Avatar className="size-6 rounded-none">
                <AvatarFallback className="rounded-none bg-black font-mono text-[11px] font-bold text-white">
                  P
                </AvatarFallback>
              </Avatar>
              <ChevronDown className="h-3 w-3" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52 rounded-none border-2 border-black">
            <DropdownMenuLabel className="font-mono text-[11px] uppercase tracking-widest text-black/60">
              Mi cuenta
            </DropdownMenuLabel>
            <DropdownMenuItem asChild className="rounded-none text-sm font-semibold">
              <Link href="/promoter/integrations">
                <Link2 className="h-4 w-4" />
                Integraciones
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={openHelp} className="rounded-none text-sm font-semibold">
              <Keyboard className="h-4 w-4" />
              Atajos de teclado
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="rounded-none text-sm font-semibold">
              <LogOut className="h-4 w-4" />
              Cerrar sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
