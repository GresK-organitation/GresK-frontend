"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp, MessageSquare } from "lucide-react"
import { EDITORIAL_CARD } from "@/components/ui/editorial"
import type { EmailDetailResponse } from "@/lib/api/types/email"

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  })
}

/** Conversación del hilo (recibidos y enviados). Solo se pinta si hay más de un mensaje. */
export function EmailThreadCard({ thread, currentId }: { thread: EmailDetailResponse[]; currentId: string }) {
  const [open, setOpen] = useState(true)
  if (thread.length < 2) return null

  return (
    <div className={`overflow-hidden ${EDITORIAL_CARD}`}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-6 py-4 text-sm font-bold text-black hover:bg-[#F4F1EA]"
      >
        <span className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-black/60" />
          Conversación · {thread.length} mensajes
        </span>
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>
      {open && (
        <ol className="divide-y divide-black/15 border-t border-black/15">
          {thread.map((m) => {
            const mine = m.direction === "OUTBOUND"
            return (
              <li key={m.id} className={`px-6 py-4 ${m.id === currentId ? "bg-[#F4F1EA]" : ""}`}>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest ${
                    mine ? "bg-black text-white" : "border border-black text-black"
                  }`}>
                    {mine ? "Tú" : m.fromName ?? m.fromAddress}
                  </span>
                  <span className="font-mono text-[11px] text-black/65">{formatDate(m.receivedAt)}</span>
                  {m.id === currentId && (
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/65">· este email</span>
                  )}
                </div>
                <pre className="line-clamp-6 whitespace-pre-wrap font-sans text-sm font-medium leading-relaxed text-black/70">
                  {m.bodyText}
                </pre>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
