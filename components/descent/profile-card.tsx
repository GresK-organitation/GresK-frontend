"use client"

import Link from "next/link"
import { EarlyStamp } from "@/components/descent/early-stamp"
import { useDescentStats } from "@/hooks/use-descent-stats"
import { useAuth } from "@/lib/auth-context"
import { LEVELS } from "@/lib/discovery/depth"

/** Resumen de tu Descenso en Perfil: profundidad máxima, descubrimientos y sellos. */
export function DescentProfileCard() {
  const { isLoggedIn } = useAuth()
  const { count, record, stamps } = useDescentStats(isLoggedIn)

  return (
    <section className="mb-6 border border-black bg-black p-4 text-white" aria-label="Tu descenso">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#FF3B00]">{"// Descenso"}</p>
          <p className="mt-1 font-sans text-2xl font-black uppercase leading-tight tracking-tight">
            Nivel {record} · {LEVELS[record].name}
          </p>
          <p className="mt-1 font-mono text-[11px] font-bold uppercase tracking-wider text-white/60">
            {count} {count === 1 ? "descubierto" : "descubiertos"} · {stamps} {stamps === 1 ? "sello" : "sellos"}
          </p>
        </div>
        {stamps > 0 && <EarlyStamp small />}
      </div>

      <div className="mt-4 flex gap-1" role="img" aria-label={`Profundidad máxima: nivel ${record} de 3`}>
        {LEVELS.map((l) => (
          <span
            key={l.level}
            className={`h-2 flex-1 ${l.level <= record && count > 0 ? "bg-[#FF3B00]" : "bg-white/20"}`}
          />
        ))}
      </div>

      <Link
        href="/explora"
        className="mt-4 inline-flex min-h-11 items-center border-2 border-white px-3 font-mono text-xs font-bold uppercase tracking-widest transition-colors hover:border-[#FF3B00] hover:bg-[#FF3B00] hover:text-black"
      >
        [ Seguir bajando -&gt; ]
      </Link>
    </section>
  )
}
