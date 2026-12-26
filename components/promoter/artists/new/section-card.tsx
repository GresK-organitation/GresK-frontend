"use client"

import { useState } from "react"
import { EDITORIAL_CARD } from "@/components/ui/editorial"
import { CheckCircle2 } from "lucide-react"

export function SectionCard({
  title,
  subtitle,
  icon: Icon,
  complete,
  defaultOpen = true,
  children,
}: {
  title: string
  subtitle: string
  icon: React.ElementType
  complete: boolean
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className={`p-6 ${EDITORIAL_CARD}`}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center border border-black ${complete ? "bg-black text-white" : "bg-white text-black"}`}>
            {complete ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-4 w-4" />}
          </div>
          <div>
            <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">{title}</h2>
            <p className="font-mono text-[11px] text-black/60">{subtitle}</p>
          </div>
        </div>
        <span className="shrink-0 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          {open ? "OCULTAR" : "MOSTRAR"}
        </span>
      </button>
      {open && <div className="mt-5">{children}</div>}
    </section>
  )
}

export function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
      {children}
    </span>
  )
}
