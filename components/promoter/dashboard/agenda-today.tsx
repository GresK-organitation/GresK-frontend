import { Check, Plus, X } from "lucide-react"
import type { AgendaViewItem } from "@/lib/api/types/agenda"
import { EDITORIAL_CARD, SkeletonBlock } from "@/components/ui/editorial"

/** Agenda de hoy: las tareas pendientes ya salen en "Ahora", aquí va el resto del día. */
export function AgendaToday({
  items,
  onAdd,
  onComplete,
  onDelete,
}: {
  items: AgendaViewItem[] | null
  onAdd: () => void
  onComplete: (id: string) => void
  onDelete: (id: string) => void
}) {
  const visible = (items ?? []).filter((i) => !(i.type === "TASK" && !i.completed && i.source !== "GRESK_EVENT"))

  return (
    <div className={`p-6 md:p-8 ${EDITORIAL_CARD}`}>
      <div className="mb-6 flex items-center justify-between border-b border-black pb-3">
        <h3 className="font-sans text-xl font-black uppercase tracking-tight text-black">Agenda de hoy</h3>
        <button
          onClick={onAdd}
          aria-label="Añadir entrada a la agenda"
          className="flex h-10 w-10 items-center justify-center border-2 border-black transition-colors hover:bg-black hover:text-white"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>

      {items === null ? (
        <SkeletonBlock className="h-16" />
      ) : visible.length === 0 ? (
        <p className="font-mono text-xs uppercase tracking-widest text-black/65">
          Sin entradas para hoy.{" "}
          <button onClick={onAdd} className="font-bold text-black underline underline-offset-4 hover:text-[#c42e00]">
            Añadir tarea
          </button>{" "}
          ·{" "}
          <a href="#calendario" className="font-bold text-black underline underline-offset-4 hover:text-[#c42e00]">
            Ver calendario
          </a>
        </p>
      ) : (
        <div className="space-y-0.5">
          {[...visible]
            .sort((a, b) => (a.startAt ?? "").localeCompare(b.startAt ?? ""))
            .map((item) => {
              const isGresk = item.source === "GRESK_EVENT"
              const isTask = item.type === "TASK" && !isGresk
              const needsAttention = isTask && !item.completed
              return (
                <div
                  key={item.id}
                  className={`group flex items-start gap-3 border-l-2 px-3 py-2.5 transition-colors hover:bg-[#F4F1EA] ${
                    needsAttention ? "border-[#FF3B00]" : "border-transparent"
                  }`}
                >
                  {isTask ? (
                    <button
                      onClick={() => !item.completed && onComplete(item.id)}
                      aria-label="Completar tarea"
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border-2 border-black transition-colors ${
                        item.completed ? "bg-black" : "bg-white hover:bg-[#FF3B00]"
                      }`}
                    >
                      {item.completed && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />}
                    </button>
                  ) : (
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 ${isGresk ? "bg-black" : "bg-black/30"}`} />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold leading-snug ${item.completed ? "text-black/60 line-through" : "text-black"}`}>
                      {item.title}
                    </p>
                    {item.startAt && !item.allDay && (
                      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
                        {new Date(item.startAt).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    )}
                  </div>
                  {!isGresk && (
                    <button
                      onClick={() => onDelete(item.id)}
                      aria-label="Eliminar entrada"
                      className="invisible shrink-0 text-black/60 hover:text-[#c42e00] group-hover:visible"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              )
            })}
        </div>
      )}
    </div>
  )
}
