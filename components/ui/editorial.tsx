import Link from "next/link"
import { Navbar } from "@/components/navigation/navbar"

/**
 * Primitivas del lenguaje "Brutalismo Editorial / Digital Swiss Style" de Inicio
 * (`/feed`) y Perfil: fondo crema, bordes negros, sin radios, mono en mayúsculas
 * y un único acento #FF3B00.
 */

export const EDITORIAL_BTN =
  "editorial-btn inline-flex items-center justify-center gap-2 border-2 border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white disabled:opacity-50"
export const EDITORIAL_BTN_INVERSE =
  "editorial-btn-inverse inline-flex items-center justify-center gap-2 border-2 border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
export const EDITORIAL_CHIP =
  "inline-block bg-black px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white"
export const EDITORIAL_INPUT =
  "w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"

/** Badge de estado semántico sin colores nuevos: error = naranja sólido, warning = naranja con borde, success = negro, info = borde negro. */
export function editorialStatusBadge(status: "success" | "warning" | "error" | "info" | "neutral") {
  const base = "editorial-badge px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest border"
  const tone = {
    error: "border-[#FF3B00] bg-[#FF3B00] text-black",
    warning: "border-[#FF3B00] bg-white text-[#c42e00]",
    success: "border-black bg-black text-white",
    info: "border-black bg-white text-black",
    neutral: "border-black/40 bg-white text-black/60",
  }[status]
  return `${base} ${tone}`
}

export const EDITORIAL_CARD = "border border-black bg-white"

/**
 * Contenedor de página del panel de promotora: el fondo crema lo pone
 * `PromoterShell` (SidebarInset), así que aquí solo va el ancho y el padding.
 */
export function PromoterPage({ children }: { children: React.ReactNode }) {
  return (
    <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 pb-24 pt-8 outline-none md:px-8">
      {children}
    </main>
  )
}

export function SectionHeading({
  index,
  title,
  href,
  note,
  compact = false,
}: {
  index: string
  title: string
  href?: string
  /** Línea mono bajo el título (p. ej. el periodo de un ranking). */
  note?: string
  /** Cabecera baja de una línea (móvil): para vistas donde el contenido debe verse en la primera pantalla. */
  compact?: boolean
}) {
  return (
    <div
      className={`flex items-end justify-between gap-3 border-b-2 border-black ${
        compact ? "mb-4 pb-2" : "mb-6 pb-3"
      }`}
    >
      <div>
        <h2
          className={`editorial-section-title font-sans font-black uppercase tracking-tight text-black ${
            compact ? "text-xl!" : "text-2xl sm:text-3xl"
          }`}
        >
          <span className="text-[#FF3B00]">{index}</span> / {title}
        </h2>
        {note && (
          <p className="mt-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-black/65">{note}</p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className="shrink-0 whitespace-nowrap font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:opacity-60"
        >
          [ VER TODO ]
        </Link>
      )}
    </div>
  )
}

export function EmptyBlock({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  /** Qué hacer ahora: un vacío con una salida clara en vez de un callejón sin salida. */
  action?: { label: string; href: string }
}) {
  return (
    <div className="border border-black bg-white px-6 py-16 text-center">
      <p className="editorial-empty-title font-mono text-sm font-bold uppercase tracking-widest text-black">{title}</p>
      {description && (
        <p className="mx-auto mt-2 max-w-xs font-mono text-xs text-black/65">{description}</p>
      )}
      {action && (
        <Link href={action.href} className={`${EDITORIAL_BTN_INVERSE} mt-5`}>
          {action.label}
        </Link>
      )}
    </div>
  )
}

export function SkeletonBlock({ className = "h-32" }: { className?: string }) {
  return <div className={`w-full animate-pulse border border-black/15 bg-black/5 ${className}`} />
}

/** Página con fondo crema, Navbar y contenedor estándar (max-w-4xl). */
export function EditorialShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F4F1EA]">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 pb-32 pt-24 md:px-8">{children}</main>
    </div>
  )
}

export function EditorialBackLink({
  href,
  label,
  className = "mb-6",
}: {
  href: string
  label: string
  className?: string
}) {
  return (
    <Link
      href={href}
      className={`${className} inline-block font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#c42e00]`}
    >
      [ &lt;- {label} ]
    </Link>
  )
}

/** Cabecera `GRESK // TÍTULO` con eyebrow `// NOMBRE`, igual que la de `/feed`. */
export function EditorialPageTitle({
  eyebrow,
  title,
  action,
  brand = true,
  help,
  description,
}: {
  eyebrow?: string
  title: string
  action?: React.ReactNode
  /** Ayuda del glosario junto al título (p. ej. `<HelpTip term="opcion" />`). */
  help?: React.ReactNode
  /** Una frase bajo el título que dice para qué sirve la pantalla. */
  description?: string
  /** Antepone `GRESK //` al título. Desactivar en pantallas internas donde ya hay marca en el shell. */
  brand?: boolean
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b-2 border-black pb-4 sm:mb-10 sm:pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="editorial-eyebrow font-mono text-xs font-bold uppercase tracking-[0.3em] text-black/65">
          {eyebrow ? `// ${eyebrow.toUpperCase()}` : "// CARGANDO"}
        </p>
        <h1 className="editorial-title mt-1 font-sans text-[1.65rem] font-black uppercase leading-none tracking-tight text-black sm:text-5xl">
          {brand && (
            <span className="editorial-brand">
              GRESK <span className="text-[#FF3B00]">{"//"}</span>{" "}
            </span>
          )}
          {title}
          {help && <span className="ml-3 inline-block align-middle text-base font-normal normal-case">{help}</span>}
        </h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-black/70">{description}</p>}
      </div>
      {action}
    </div>
  )
}

/** Subtabs rectangulares. Activo: negro; inactivo: borde negro. */
export const editorialTabClass = (active: boolean) =>
  `editorial-tab border border-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest transition-colors ${
    active ? "bg-black text-white" : "bg-white text-black hover:bg-black hover:text-white"
  }`
