import { LEGAL_UPDATED } from "@/lib/legal"

export function LegalTitle({ title, intro }: { title: string; intro: string }) {
  return (
    <>
      <h1 className="text-[clamp(36px,6vw,64px)]! font-black! leading-none! tracking-[-0.04em]!">{title}</h1>
      <p className="mt-6 text-lg leading-normal text-black/75">{intro}</p>
      <p className="mt-3 font-mono text-xs text-black/65">Última actualización: {LEGAL_UPDATED}</p>
    </>
  )
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12 flex flex-col gap-4 leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
      <h2 className="text-2xl! font-black!">{title}</h2>
      {children}
    </section>
  )
}

/** Tabla que se desplaza sola en el móvil, también con el teclado. */
export function LegalTable({ caption, head, rows }: { caption: string; head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div role="region" aria-label={caption} tabIndex={0} className="overflow-x-auto border border-black bg-white">
      <table className="w-full min-w-[640px] border-collapse text-left text-[15px] leading-normal">
        <thead className="bg-black text-white">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-bold">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-black/20 align-top">
              {row.map((cell, j) => <td key={j} className="px-4 py-3">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
