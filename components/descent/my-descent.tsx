"use client"

import { useState } from "react"
import Link from "next/link"
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { EarlyStamp } from "@/components/descent/early-stamp"
import { useDescentStats } from "@/hooks/use-descent-stats"
import { useAuth } from "@/lib/auth-context"
import { LEVELS } from "@/lib/discovery/depth"

/** `[ N DESCUBIERTOS · RÉCORD n ]` y, al tocarlo, tu lista de descubrimientos con sus sellos. */
export function MyDescent() {
  const { isLoggedIn } = useAuth()
  const { entries, count, record, stamps, stampFor } = useDescentStats(isLoggedIn)
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="min-h-11 border px-3 font-mono text-[11px] font-bold uppercase tracking-widest"
          style={{ borderColor: "var(--d-fg)", color: "var(--d-fg)" }}
        >
          [ {count} {count === 1 ? "descubierto" : "descubiertos"} · récord {record} ]
        </button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="max-h-[85vh] overflow-y-auto rounded-none border-t-2 border-black bg-[#F4F1EA] text-black"
      >
        <SheetHeader>
          <SheetTitle className="font-sans font-black uppercase tracking-tight text-black">
            <span className="text-[#FF3B00]">//</span> Mi descenso
          </SheetTitle>
          <SheetDescription className="font-mono text-[11px] font-bold uppercase tracking-wider text-black/60">
            {count} {count === 1 ? "descubierto" : "descubiertos"} · récord nivel {record} · {stamps} {stamps === 1 ? "sello" : "sellos"}
          </SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          {entries.length === 0 ? (
            <p className="border border-dashed border-black p-4 font-mono text-xs font-bold uppercase leading-relaxed tracking-wide">
              Aún no has descubierto a nadie. Guarda, pide o escucha a un artista y aparecerá aquí.
            </p>
          ) : (
            <ul className="space-y-2">
              {[...entries].reverse().map((e) => {
                const stamp = stampFor(e.artistId)
                return (
                  <li key={e.artistId} className="flex items-center gap-3 border border-black bg-white p-3">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/descubre/${e.artistId}`}
                        className="block truncate font-sans text-lg font-black uppercase leading-tight tracking-tight hover:text-[#FF3B00]"
                      >
                        {e.name}
                      </Link>
                      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-black/55">
                        Nivel {e.level} · {LEVELS[e.level].name}
                        {stamp === "attended" && " · lo viste en directo"}
                        {stamp === "grew" && " · ha crecido"}
                      </p>
                    </div>
                    {stamp && <EarlyStamp small />}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
