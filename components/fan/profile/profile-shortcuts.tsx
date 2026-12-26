import Link from "next/link"

const SHORTCUTS = [
  { href: "/journal", label: "Diario", hint: "Tus conciertos, apuntados por ti" },
  { href: "/lists", label: "Listas", hint: "Las tuyas y las que sigues" },
  { href: "/creadores", label: "Creadores", hint: "A quién sigues y qué recomienda" },
]

/** Lo que no cabe en las cuatro pestañas. */
export function ProfileShortcuts() {
  return (
    <nav aria-label="Más en tu perfil" className="mt-8 border-2 border-black bg-white">
      {SHORTCUTS.map(({ href, label, hint }) => (
        <Link
          key={href}
          href={href}
          className="group flex min-h-16 items-center justify-between gap-3 border-b border-black px-4 py-3 transition-colors last:border-b-0 hover:bg-black"
        >
          <span className="min-w-0">
            <span className="block font-sans text-lg font-black uppercase leading-tight tracking-tight text-black group-hover:text-white">{label}</span>
            <span className="mt-0.5 block font-sans text-sm text-black/65 group-hover:text-white/75">{hint}</span>
          </span>
          <span aria-hidden className="shrink-0 font-mono text-sm font-bold text-black group-hover:text-white">-&gt;</span>
        </Link>
      ))}
    </nav>
  )
}
