import { Newspaper, ExternalLink } from "lucide-react"
import type { Chronicle } from "@/lib/api/tendencias"

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })
}

export function ChronicleCard({ chronicle }: { chronicle: Chronicle }) {
  return (
    <a
      href={chronicle.link}
      target="_blank"
      rel="noopener noreferrer"
      className="flex flex-col gap-2 rounded-3xl border border-gray-200 bg-white p-5 transition-all hover:border-black hover:shadow-lg"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500">
          <Newspaper className="h-3 w-3" /> {chronicle.sourceName}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
          {fmtDate(chronicle.originalPublishedAt)}
        </span>
      </div>
      <h3 className="text-base font-black text-black">{chronicle.title}</h3>
      <p className="text-sm font-medium text-gray-500">{chronicle.excerpt}</p>
      <span className="mt-1 flex items-center gap-1 text-xs font-bold text-black">
        Leer en {chronicle.sourceName} <ExternalLink className="h-3 w-3" />
      </span>
    </a>
  )
}
