import Link from "next/link"
import { Flame } from "lucide-react"
import { EDITORIAL_CARD } from "@/components/ui/editorial"

export function BringThemLink({ leads, newVotes }: { leads: number; newVotes: number }) {
  return (
    <Link
      href="/promoter/bring-them"
      className={`group mb-10 flex items-center justify-between gap-4 p-5 transition-colors hover:bg-black hover:text-white ${EDITORIAL_CARD}`}
    >
      <div className="flex items-center gap-3">
        <Flame className="h-5 w-5 shrink-0" />
        <div>
          <p className="font-sans text-sm font-black uppercase tracking-tight">
            {leads}{" "}
            {leads === 1 ? "artista con demanda" : "artistas con demanda"} en tu ciudad
          </p>
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest opacity-75">
            +{newVotes} votos nuevos esta semana
          </p>
        </div>
      </div>
      <span className="shrink-0 font-mono text-xs font-bold uppercase tracking-widest group-hover:text-[#c42e00]">
        Ver →
      </span>
    </Link>
  )
}
