import Link from "next/link"
import { ListMusic, Lock } from "lucide-react"
import type { CuratedListResponse } from "@/lib/api/types/curation"

export function ListCard({ list }: { list: CuratedListResponse }) {
  return (
    <Link
      href={`/lists/${list.listId}`}
      className="flex flex-col gap-3 rounded-3xl border border-gray-200 bg-white p-5 transition-all hover:border-black hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gray-50">
          <ListMusic className="h-4 w-4 text-black" />
        </div>
        {list.visibility === "PRIVATE" && (
          <span className="flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-2 py-1 text-[9px] font-bold uppercase tracking-widest text-gray-500">
            <Lock className="h-2.5 w-2.5" /> Privada
          </span>
        )}
      </div>
      <div>
        <p className="truncate text-base font-black text-black">{list.title}</p>
        {list.description && <p className="mt-1 line-clamp-2 text-xs text-gray-500">{list.description}</p>}
      </div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
        {list.items.length} {list.items.length === 1 ? "elemento" : "elementos"}
      </p>
    </Link>
  )
}
