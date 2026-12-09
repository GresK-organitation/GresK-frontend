"use client"

import { useState } from "react"
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import {
  RadarFilterFields,
  countActiveRadarFilters,
  type LocationlessFilters,
} from "@/components/discovery/radar-filter-fields"
import { EDITORIAL_BTN } from "@/components/ui/editorial"

/** Botón `[ FILTROS · n ]` que abre una hoja con todos los filtros (móvil y escritorio). */
export function RadarFilterPanel({
  filters,
  onChange,
}: {
  filters: LocationlessFilters
  onChange: (filters: LocationlessFilters) => void
}) {
  const [sheetOpen, setSheetOpen] = useState(false)
  const activeCount = countActiveRadarFilters(filters)

  return (
    <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
      <SheetTrigger asChild>
        <button type="button" className={`${EDITORIAL_BTN} shrink-0 px-3! py-1.5! text-[11px]!`}>
          [ FILTROS{activeCount > 0 ? ` · ${activeCount}` : ""} ]
        </button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="max-h-[85vh] overflow-y-auto rounded-none border-t-2 border-black bg-[#F4F1EA] text-black"
      >
        <SheetHeader>
          <SheetTitle className="font-sans font-black uppercase tracking-tight text-black">
            <span className="text-[#FF3B00]">//</span> Filtros
          </SheetTitle>
          <SheetDescription className="sr-only">Filtros de artistas cerca de ti</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          <RadarFilterFields filters={filters} onChange={onChange} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
