"use client"

import { useState } from "react"
import { getDaySheet, updateDaySheet } from "@/lib/api/booking"
import type { BookingResponse, DaySheet } from "@/lib/api/types/booking"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, EDITORIAL_INPUT, SectionHeading } from "@/components/ui/editorial"
import { toDateInput } from "@/lib/utils/date-input"
import { toast } from "@/lib/toast"

/** Hoja de ruta del día, en JSON hasta que tenga su propio formulario. */
export function DaySheetEditor({ booking, onChange }: {
  booking: BookingResponse
  onChange: (booking: BookingResponse) => void
}) {
  const [daySheetText, setDaySheetText] = useState("")
  const [daySheetLoaded, setDaySheetLoaded] = useState(false)
  const [savingDaySheet, setSavingDaySheet] = useState(false)

  async function loadDaySheet() {
    try {
      const data: DaySheet = (await getDaySheet(booking.id)) ?? {
        showDate: toDateInput(booking.eventDate),
        entries: [{ time: "18:00", type: "SOUNDCHECK", label: "Prueba de sonido", notes: null }],
      }
      setDaySheetText(JSON.stringify(data, null, 2))
      setDaySheetLoaded(true)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se ha podido cargar la hoja de ruta")
    }
  }

  async function handleSaveDaySheet() {
    let parsed: DaySheet
    try {
      parsed = JSON.parse(daySheetText)
    } catch {
      toast.error("La hoja de ruta tiene que ser un JSON válido")
      return
    }
    try {
      setSavingDaySheet(true)
      onChange(await updateDaySheet(booking.id, parsed))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se ha podido guardar la hoja de ruta")
    } finally {
      setSavingDaySheet(false)
    }
  }

  return (
    <section>
      <SectionHeading index="02" title="Day sheet" />
      <div className={`p-6 ${EDITORIAL_CARD}`}>
        {!daySheetLoaded && (
          <button onClick={loadDaySheet} className={EDITORIAL_BTN}>
            Cargar
          </button>
        )}
        {daySheetLoaded && (
          <>
            <textarea
              aria-label="Hoja de ruta"
              value={daySheetText}
              onChange={(e) => setDaySheetText(e.target.value)}
              rows={8}
              className={EDITORIAL_INPUT}
            />
            <button onClick={handleSaveDaySheet} disabled={savingDaySheet} className={`mt-3 ${EDITORIAL_BTN_INVERSE}`}>
              {savingDaySheet ? "Guardando…" : "Guardar day sheet"}
            </button>
          </>
        )}
      </div>
    </section>
  )
}
