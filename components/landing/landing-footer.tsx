import Link from "next/link"
import { es, type LandingContent } from "./content/es"

/** Pie de la landing y de las páginas legales, que están solo en castellano. */
export function LandingFooter({ t = es.footer }: { t?: LandingContent["footer"] }) {
  const legal = [
    ["/aviso-legal", t.legal],
    ["/privacidad", t.privacy],
    ["/cookies", t.cookies],
  ]

  return (
    <footer className="bg-black py-10 text-white">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-x-8 gap-y-4 px-6">
        <span className="text-2xl font-black tracking-[-0.04em]">GresK</span>
        <nav aria-label={t.label} className="flex flex-wrap gap-x-6 text-sm">
          {legal.map(([href, label]) => (
            <Link key={href} href={href} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-[#FF3B00]">
              {label}
            </Link>
          ))}
        </nav>
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/70">{t.tagline}</span>
      </div>
    </footer>
  )
}
