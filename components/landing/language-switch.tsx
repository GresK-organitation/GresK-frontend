"use client"

import type { SurveyLang } from "@/lib/api/landing"

const LANGUAGES = [
  { lang: "es", href: "/", short: "ES", name: "Castellano" },
  { lang: "ca", href: "/ca", short: "CA", name: "Català" },
]

/** Cambia de idioma sin perder el apartado ni el `?ref=` del enlace, que dice de dónde viene cada respuesta. */
export function LanguageSwitch({ lang }: { lang: SurveyLang }) {
  return (
    <div className="flex border border-black font-mono text-xs">
      {LANGUAGES.map((l) => (
        <a
          key={l.lang}
          href={l.href}
          lang={l.lang}
          hrefLang={l.lang}
          aria-label={`${l.short}, ${l.name}`}
          aria-current={l.lang === lang ? "page" : undefined}
          onClick={(e) => { e.currentTarget.href = l.href + window.location.search + window.location.hash }}
          className={`inline-flex min-h-11 min-w-9 items-center justify-center ${l.lang === lang ? "bg-black text-white" : "bg-white text-black hover:bg-[#F4F1EA]"}`}
        >
          {l.short}
        </a>
      ))}
    </div>
  )
}
