import type { Chronicle } from "@/lib/api/types/trends"
import { ago } from "./model"

const external = { target: "_blank", rel: "noopener noreferrer" } as const

/** "Se cuenta" como portada de periódico: una noticia grande y dos pequeñas. Solo tipografía. */
export function SeCuentaPortada({ chronicles, fresh }: { chronicles: Chronicle[]; fresh: number }) {
  const [lead, ...rest] = chronicles
  if (!lead) return null

  return (
    <section aria-label="Se cuenta" className="-mx-4 border-y-2 border-black bg-white md:mx-0 md:border-x-2">
      <div className="flex items-end justify-between gap-3 border-b border-black px-4 pb-2.5 pt-4">
        <h2 className="font-sans text-4xl! font-black uppercase leading-none tracking-tighter text-black">Se cuenta</h2>
        <p className="text-right font-mono text-[11px] font-bold uppercase text-black">
          En los medios
          {fresh > 0 && <><br />{fresh} {fresh === 1 ? "nueva" : "nuevas"}</>}
        </p>
      </div>
      <a href={lead.link} {...external} className="block border-b border-black p-4">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black">
          {lead.sourceName} · {ago(lead.originalPublishedAt)}
        </p>
        <h3 className="mt-2 font-sans text-[27px]! font-black leading-[1.05] text-black">{lead.title}</h3>
        <p className="mt-2.5 line-clamp-3 font-sans text-sm leading-relaxed text-black/80">{lead.excerpt}</p>
      </a>
      {rest.length > 0 && (
        <div className="grid grid-cols-2 divide-x divide-black">
          {rest.slice(0, 2).map((c) => (
            <a key={c.id} href={c.link} {...external} className="flex flex-col justify-between gap-2.5 px-4 py-3.5">
              <span className="line-clamp-4 font-sans text-[15px] font-bold leading-tight text-black">{c.title}</span>
              <span className="font-mono text-[11px] uppercase text-black/70">{c.sourceName}</span>
            </a>
          ))}
        </div>
      )}
    </section>
  )
}

/** Más abajo, las noticias vuelven de tres en tres. */
export function SeCuentaTrio({ chronicles, continued = false }: {
  chronicles: Chronicle[]
  /** Sigue a otro trío: se une a él sin repetir el título. */
  continued?: boolean
}) {
  return (
    <section aria-label="Se cuenta" className={continued ? "-mt-7" : undefined}>
      {!continued && (
        <h2 className="border-b-2 border-black pb-2 font-sans text-lg! font-black uppercase text-black">
          <span className="text-[#FF3B00]">{"//"}</span> Se cuenta
        </h2>
      )}
      <ul>
        {chronicles.map((c) => (
          <li key={c.id} className="border-b border-black/20">
            <a href={c.link} {...external} className="flex flex-col gap-1 py-3.5">
              <span className="font-sans text-[15px] font-bold leading-snug text-black">{c.title}</span>
              <span className="font-mono text-[11px] uppercase text-black/70">
                {c.sourceName} · {ago(c.originalPublishedAt)}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
