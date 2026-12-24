import Link from "next/link"
import { Sparkles } from "lucide-react"
import { toRadarPoints } from "@/lib/api/musicdna"
import type { UserMusicDnaResponse } from "@/lib/api/types/musicdna"
import { MusicDnaRadarChart } from "@/components/fan/profile/music-dna-radar-chart"

export function MusicDnaEmptyState() {
  return (
    <div className="flex flex-col items-center border border-black bg-white px-6 py-16 text-center">
      <Sparkles className="h-8 w-8 text-black/40" />
      <h3 className="mt-4 font-sans text-xl font-black uppercase text-black">Tu ADN se está formando</h3>
      <p className="mt-2 max-w-sm font-mono text-xs text-black/50">
        Documenta tu primer concierto o valora un evento al que hayas asistido para que podamos calcular tu ADN musical.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/journal"
          className="border-2 border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
        >
          Documentar un concierto
        </Link>
        <Link
          href="/my-events"
          className="border-2 border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
        >
          Valorar un evento
        </Link>
      </div>
    </div>
  )
}

/**
 * Estado para dataSufficiency = INSUFFICIENT (<3 eventos documentados): el
 * backend ya calcula un ADN provisional, pero no debe presentarse como un
 * perfil "confiable" — radar atenuado + placeholder, sin badge fuerte.
 */
export function MusicDnaInsufficientState({ dna }: { dna: UserMusicDnaResponse }) {
  return (
    <div className="flex flex-col items-center border border-dashed border-black bg-white px-6 py-12 text-center">
      <div className="opacity-30 grayscale">
        <MusicDnaRadarChart primary={toRadarPoints(dna)} size={220} />
      </div>
      <div className="mt-2 flex items-center gap-1.5 border border-black bg-white px-2 py-1">
        <Sparkles className="h-3 w-3 text-black/40" />
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">ADN en formación</span>
      </div>
      <p className="mt-3 max-w-sm font-mono text-xs text-black/50">
        Todavía no tenemos datos suficientes para un perfil fiable. Documenta o valora más conciertos para desbloquear tu ADN completo — y poder compartirlo.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/journal"
          className="border-2 border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
        >
          Documentar un concierto
        </Link>
        <Link
          href="/my-events"
          className="border-2 border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
        >
          Valorar un evento
        </Link>
      </div>
    </div>
  )
}
