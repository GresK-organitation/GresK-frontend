"use client"

import Image from "next/image"
import Link from "next/link"
import { type EventLocation } from "@/components/dashboard/event-map"

const MONTH_ORDER: Record<string, number> = {
  ENE: 1, FEB: 2, MAR: 3, ABR: 4, MAY: 5, JUN: 6,
  JUL: 7, AGO: 8, SEP: 9, OCT: 10, NOV: 11, DIC: 12,
}

function parseDateScore(dateStr: string): number {
  if (!dateStr) return Infinity
  const iso = Date.parse(dateStr)
  if (!isNaN(iso)) return iso
  const parts = dateStr.trim().split(" ")
  if (parts.length === 2) {
    const day = parseInt(parts[0], 10)
    const month = MONTH_ORDER[parts[1].toUpperCase()] ?? 0
    const now = new Date()
    const year = month < now.getMonth() + 1 ? now.getFullYear() + 1 : now.getFullYear()
    return new Date(year, month - 1, day).getTime()
  }
  return Infinity
}

interface EventStripProps {
  events: EventLocation[]
}

export function EventStrip({ events }: EventStripProps) {
  const sorted = [...events].sort(
    (a, b) => parseDateScore(a.date) - parseDateScore(b.date)
  )

  if (sorted.length === 0) return null

  return (
    <div className="absolute bottom-0 left-0 right-0 z-10 pointer-events-none bg-gradient-to-t from-[#F4F1EA] via-[#F4F1EA]/90 to-transparent pt-28 pb-4">
      {/* Contador */}
      <div className="pointer-events-auto px-4 mb-3 flex justify-center">
        <span className="inline-flex items-center gap-2 border border-black bg-white px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
          <span className="h-1.5 w-1.5 bg-[#FF3B00]" />
          [ {sorted.length} EVENTOS CERCA ]
        </span>
      </div>

      {/* Tarjetas centradas con scroll */}
      <div className="pointer-events-auto w-full overflow-x-auto scrollbar-none">
        <div className="flex gap-3 pb-2 px-4 w-max mx-auto">
        {sorted.map((event) => (
          <Link
            key={event.id}
            href={`/events/${event.id}`}
            className="group flex w-44 shrink-0 flex-col border border-black bg-white transition-colors hover:bg-[#F4F1EA]"
          >
            {/* Imagen */}
            <div className="relative h-28 w-full overflow-hidden border-b border-black bg-black/5">
              {event.imageUrl ? (
                <Image
                  src={event.imageUrl}
                  alt={event.title}
                  fill
                  className="object-cover grayscale transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="h-full w-full bg-black/5" />
              )}
              <span className="absolute left-0 top-0 bg-[#FF3B00] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
                {event.date}
              </span>
            </div>

            {/* Info */}
            <div className="space-y-1 p-3">
              <p className="truncate font-sans text-sm font-black uppercase leading-tight tracking-tight text-black">
                {event.title}
              </p>
              <p className="truncate font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
                {"//"} {event.venue}
              </p>
            </div>
          </Link>
        ))}
        </div>
      </div>
    </div>
  )
}
