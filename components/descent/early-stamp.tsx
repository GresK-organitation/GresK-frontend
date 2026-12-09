/** Sello `LO VISTE ANTES`: mismo lenguaje que el sello del pasaporte (naranja, doble borde, inclinado). */
export function EarlyStamp({ small = false }: { small?: boolean }) {
  return (
    <div
      role="img"
      aria-label="Sello: lo viste antes"
      className={`-rotate-6 border-double border-[#FF3B00] bg-transparent text-center text-[#FF3B00] ${
        small ? "border-2 px-1.5 py-1" : "border-4 px-3 py-2"
      }`}
    >
      <p className="font-mono text-[10px] font-black uppercase tracking-[0.2em]">Sello</p>
      <p
        className={`font-sans font-black uppercase leading-[0.9] tracking-tight ${
          small ? "text-xs" : "text-lg"
        }`}
      >
        Lo viste
        <br />
        antes
      </p>
    </div>
  )
}
