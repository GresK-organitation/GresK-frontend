"use client"

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import {
  Building2,
  Bus,
  CalendarClock,
  CalendarDays,
  Euro,
  FileText,
  Flame,
  Inbox,
  LayoutDashboard,
  Link2,
  ListTodo,
  LogOut,
  Mail,
  Mic2,
  QrCode,
  Rocket,
  Search,
  Keyboard,
  type LucideIcon,
  SlidersHorizontal,
} from "lucide-react"
import { globalSearch } from "@/lib/api/overview"
import { SHOW_DRAFT_STORAGE_KEY } from "@/lib/api/show"
import { useAuth } from "@/lib/auth-context"

// ── Acciones ──────────────────────────────────────────────────────────────────

type Group = "Crear" | "Ir a" | "Cuenta" | "Producciones" | "Artistas" | "Contratos" | "Emails"

interface Item {
  key: string
  group: Group
  title: string
  detail?: string
  icon?: LucideIcon
  /** Palabras extra con las que también se encuentra (sin acentos, en minúsculas). */
  keywords?: string
  run: () => void
}

const MIN_QUERY = 2
const NO_ITEMS: Item[] = []
const DEBOUNCE_MS = 250

function norm(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
}

// ── Contexto para abrir la paleta y la ayuda desde cualquier parte del panel ──

export type PaletteMode = "all" | "create"

interface CommandsContextValue {
  openPalette: (mode?: PaletteMode) => void
  openHelp: () => void
}

const CommandsContext = createContext<CommandsContextValue>({ openPalette: () => {}, openHelp: () => {} })

export const usePromoterCommands = () => useContext(CommandsContext)

export { CommandsContext }

// ── Paleta ────────────────────────────────────────────────────────────────────

/**
 * Paleta de comandos (⌘K / Ctrl+K, `/` o `C`): busca producciones, artistas, contratos y emails y ejecuta acciones
 * ("Nueva producción", "Ir a contratos"…). Se maneja entera con teclado.
 */
export function CommandPalette({
  open,
  mode,
  onClose,
  onOpenHelp,
}: {
  open: boolean
  mode: PaletteMode
  onClose: () => void
  onOpenHelp: () => void
}) {
  // Montar el cuerpo solo al abrir deja su estado (texto, cursor, resultados) limpio cada vez, sin efectos de reinicio.
  if (!open) return null
  return <PaletteBody key={mode} mode={mode} onClose={onClose} onOpenHelp={onOpenHelp} />
}

function PaletteBody({ mode, onClose, onOpenHelp }: { mode: PaletteMode; onClose: () => void; onOpenHelp: () => void }) {
  const router = useRouter()
  const { logout } = useAuth()
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const [query, setQuery] = useState("")
  const [cursor, setCursor] = useState(0)
  // Resultado de la última búsqueda del servidor, ligado al texto que la originó (así se sabe si sigue vigente).
  const [result, setResult] = useState<{ q: string; items: Item[]; failed: boolean } | null>(null)
  const trimmed = query.trim()
  const searching = mode !== "create" && trimmed.length >= MIN_QUERY
  const current = result && result.q === trimmed ? result : null
  const hits = useMemo(() => (searching && current ? current.items : NO_ITEMS), [searching, current])
  const failed = searching && !!current?.failed
  const loading = searching && !current

  const go = useCallback((href: string) => () => { router.push(href) }, [router])

  const actions = useMemo<Item[]>(() => {
    const create: Item[] = [
      {
        key: "new-show", group: "Crear", title: "Nueva producción", icon: Rocket, keywords: "show concierto evento crear",
        run: () => {
          try { localStorage.removeItem(SHOW_DRAFT_STORAGE_KEY) } catch { /* localStorage no disponible */ }
          router.push("/promoter/new-event?new=1")
        },
      },
      { key: "new-contract", group: "Crear", title: "Nuevo contrato", icon: FileText, keywords: "crear firma", run: go("/promoter/contracts/new") },
      { key: "new-rider", group: "Crear", title: "Nuevo rider", icon: SlidersHorizontal, keywords: "crear tecnica hospitalidad", run: go("/promoter/riders/new?new=1") },
      { key: "new-tour", group: "Crear", title: "Nueva gira", icon: Bus, keywords: "crear viaje hotel", run: go("/promoter/tours/new") },
      { key: "new-task", group: "Crear", title: "Nueva tarea", icon: ListTodo, keywords: "crear recordatorio agenda", run: go("/promoter?nueva-tarea=1") },
      { key: "new-artist", group: "Crear", title: "Nuevo artista", icon: Mic2, keywords: "crear ficha", run: go("/promoter/artists/new") },
      { key: "new-booking", group: "Crear", title: "Reservar una fecha", icon: CalendarClock, keywords: "hold opcion reserva", run: go("/promoter/bookings") },
    ]
    if (mode === "create") return create
    const nav: Item[] = [
      { key: "go-home", group: "Ir a", title: "Inicio", icon: LayoutDashboard, keywords: "dashboard panel hoy", run: go("/promoter") },
      { key: "go-shows", group: "Ir a", title: "Producciones", icon: Rocket, keywords: "shows conciertos", run: go("/promoter/productions") },
      { key: "go-bookings", group: "Ir a", title: "Reservas de fecha", icon: CalendarClock, keywords: "bookings holds opciones", run: go("/promoter/bookings") },
      { key: "go-calendar", group: "Ir a", title: "Calendario", icon: CalendarDays, keywords: "agenda", run: go("/promoter#calendario") },
      { key: "go-tours", group: "Ir a", title: "Giras", icon: Bus, keywords: "viajes hoteles habitaciones libro logistica", run: go("/promoter/tours") },
      { key: "go-crew", group: "Ir a", title: "Equipo", icon: Bus, keywords: "tecnicos conductor tour manager crew", run: go("/promoter/crew") },
      { key: "go-scan", group: "Ir a", title: "Modo evento", icon: QrCode, keywords: "escaner entradas acceso", run: go("/promoter/scan") },
      { key: "go-artists", group: "Ir a", title: "Artistas", icon: Mic2, run: go("/promoter/artists") },
      { key: "go-directory", group: "Ir a", title: "Directorio", icon: Building2, keywords: "salas proveedores recintos", run: go("/promoter/venues") },
      { key: "go-bring", group: "Ir a", title: "Bring Them", icon: Flame, keywords: "demanda votos", run: go("/promoter/bring-them") },
      { key: "go-contracts", group: "Ir a", title: "Contratos", icon: FileText, keywords: "firmas", run: go("/promoter/contracts") },
      { key: "go-riders", group: "Ir a", title: "Riders", icon: SlidersHorizontal, keywords: "tecnica hospitalidad", run: go("/promoter/riders") },
      { key: "go-emails", group: "Ir a", title: "Emails", icon: Mail, keywords: "bandeja correo", run: go("/promoter/emails") },
      { key: "go-unassigned", group: "Ir a", title: "Sin asignar", icon: Inbox, keywords: "pendientes vincular", run: go("/promoter/unassigned") },
      { key: "go-finance", group: "Ir a", title: "Finanzas", icon: Euro, keywords: "dinero cobros pagos liquidaciones", run: go("/promoter/finance") },
      { key: "go-integrations", group: "Ir a", title: "Integraciones", icon: Link2, keywords: "calendario google outlook ajustes", run: go("/promoter/integrations") },
    ]
    const account: Item[] = [
      { key: "help", group: "Cuenta", title: "Atajos de teclado", icon: Keyboard, keywords: "ayuda teclas", run: onOpenHelp },
      { key: "logout", group: "Cuenta", title: "Cerrar sesión", icon: LogOut, keywords: "salir", run: () => { logout(); router.push("/") } },
    ]
    return [...create, ...nav, ...account]
  }, [mode, go, router, logout, onOpenHelp])

  // Al abrir: enfoca el campo.
  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 0)
    return () => clearTimeout(t)
  }, [])

  // Búsqueda en el servidor (con retraso) cuando hay texto suficiente.
  useEffect(() => {
    if (!searching) return
    let cancelled = false
    const t = setTimeout(() => {
      globalSearch(trimmed)
        .then((r) => {
          if (cancelled) return
          const mk = (group: Group, base: string, list: { id: string; title: string; detail: string | null }[], icon: LucideIcon): Item[] =>
            list.map((h) => ({
              key: `${group}-${h.id}`,
              group,
              title: group === "Contratos" && h.detail ? `${h.title} · ${h.detail}` : h.title || "Sin nombre",
              detail: group === "Contratos" ? undefined : h.detail ?? undefined,
              icon,
              run: () => router.push(`${base}${base.endsWith("/artists") ? "" : `/${h.id}`}`),
            }))
          setResult({
            q: trimmed,
            failed: false,
            items: [
              ...mk("Producciones", "/promoter/shows", r.shows, Rocket),
              ...mk("Artistas", "/promoter/artists", r.artists, Mic2),
              ...mk("Contratos", "/promoter/contracts", r.contracts, FileText),
              ...mk("Emails", "/promoter/emails", r.emails, Mail),
            ],
          })
        })
        .catch(() => { if (!cancelled) setResult({ q: trimmed, items: [], failed: true }) })
    }, DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [trimmed, searching, router])

  const items = useMemo<Item[]>(() => {
    const q = norm(query.trim())
    const matchedActions = q
      ? actions.filter((a) => norm(`${a.title} ${a.keywords ?? ""}`).includes(q))
      : actions
    return [...matchedActions, ...hits]
  }, [actions, hits, query])

  // El cursor nunca se sale de la lista aunque esta se acorte al escribir.
  const active = Math.min(cursor, Math.max(items.length - 1, 0))

  // Desplaza la opción activa a la vista.
  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" })
  }, [active, listId])

  function choose(item: Item) {
    onClose()
    item.run()
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault()
      onClose()
    } else if (e.key === "ArrowDown") {
      e.preventDefault()
      setCursor(Math.min(active + 1, items.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setCursor(Math.max(active - 1, 0))
    } else if (e.key === "Enter" && items[active]) {
      e.preventDefault()
      choose(items[active])
    }
  }

  // Cabeceras de grupo: se imprime la etiqueta cuando cambia el grupo.
  let lastGroup: Group | null = null

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-black/50 px-4 pt-[12vh]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === "create" ? "Crear" : "Buscar o ejecutar una acción"}
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
        className="flex max-h-[70vh] w-full max-w-xl flex-col border-2 border-black bg-white"
      >
        <div className="flex items-center gap-3 border-b-2 border-black px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-black" aria-hidden />
          <input
            aria-label="Buscar o ejecutar una acción"
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setCursor(0) }}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={items[active] ? `${listId}-${active}` : undefined}
            aria-autocomplete="list"
            placeholder={mode === "create" ? "¿Qué quieres crear?" : "Busca o escribe una acción…"}
            className="w-full bg-transparent text-base text-black outline-none placeholder:text-black/55"
          />
          <kbd className="hidden shrink-0 border border-black/30 px-1.5 font-mono text-[11px] text-black/55 sm:block">Esc</kbd>
        </div>

        <ul id={listId} role="listbox" className="overflow-y-auto py-1">
          {items.map((item, i) => {
            const header = item.group !== lastGroup ? item.group : null
            lastGroup = item.group
            const isActive = i === active
            const Icon = item.icon
            return (
              <li key={item.key} role="presentation">
                {header && (
                  <p className="px-4 pb-1 pt-3 font-mono text-[11px] font-bold uppercase tracking-widest text-black/55">{header}</p>
                )}
                <button
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => choose(item)}
                  className={`flex w-full items-center gap-3 px-4 py-2 text-left ${isActive ? "bg-black text-white" : "text-black"}`}
                >
                  {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden />}
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{item.title}</span>
                  {item.detail && <span className={`shrink-0 truncate text-xs ${isActive ? "text-white/70" : "text-black/55"}`}>{item.detail}</span>}
                </button>
              </li>
            )
          })}
          {loading && <li className="px-4 py-3 text-sm text-black/65">Buscando…</li>}
          {failed && <li className="px-4 py-3 text-sm font-semibold text-[#c42e00]">No se pudo buscar. Las acciones siguen disponibles.</li>}
          {!loading && !failed && items.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-black/65">Sin resultados para «{query.trim()}».</li>
          )}
        </ul>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-black/15 bg-[#F4F1EA] px-4 py-2 text-xs text-black/65">
          <span><kbd className="font-mono">↑↓</kbd> moverse</span>
          <span><kbd className="font-mono">Enter</kbd> elegir</span>
          <span><kbd className="font-mono">Esc</kbd> cerrar</span>
          <span className="ml-auto">Busca producciones, artistas, contratos y emails</span>
        </div>
      </div>
    </div>
  )
}
