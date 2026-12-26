import Image from "next/image"

// Piezas y clases que comparten los apartados de la landing.

export const WRAP = "mx-auto w-full max-w-[1200px] px-6"
export const H2 = "mt-3.5 text-[clamp(32px,4.5vw,56px)]! font-black! leading-none! tracking-[-0.035em]!"
export const BTN_PRIMARY =
  "inline-flex min-h-11 items-center bg-black px-6 py-4 font-bold text-white transition-colors hover:bg-neutral-800"
export const BTN_SECONDARY =
  "inline-flex min-h-11 items-center border border-black bg-white px-6 py-4 font-bold text-black transition-colors hover:bg-[#F4F1EA]"

/** Sobre fondo claro, el naranja de marca no llega al contraste mínimo en texto pequeño: va uno más oscuro. */
export function Eyebrow({ children, onBlack = false }: { children: React.ReactNode; onBlack?: boolean }) {
  return <p className={`font-mono text-xs uppercase tracking-[0.12em] ${onBlack ? "text-[#FF3B00]" : "text-[#c42e00]"}`}>{children}</p>
}

/** Rejilla de textos cortos separados por una línea, sobre fondo negro. */
export function FactGrid({ items, className = "" }: { items: { tag: string; body: string }[]; className?: string }) {
  return (
    <div className={`grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-px border border-white/35 bg-white/35 ${className}`}>
      {items.map((item) => (
        <div key={item.tag} className="bg-black p-6">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-white/65">{"// "}{item.tag}</p>
          <p className="mt-3 text-[19px] font-bold leading-[1.3]">{item.body}</p>
        </div>
      ))}
    </div>
  )
}

export type Shot = { src: string; alt: string }

/** Captura de la app en un marco de móvil. */
export function Phone({ src, alt, className = "", preload = false }: Shot & { className?: string; preload?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-[28px] border-[6px] border-black bg-[#F4F1EA] ${className}`}>
      <Image
        src={src}
        alt={alt}
        width={780}
        height={1560}
        preload={preload}
        sizes="(max-width: 640px) 45vw, 270px"
        className="block h-auto w-full"
      />
    </div>
  )
}
