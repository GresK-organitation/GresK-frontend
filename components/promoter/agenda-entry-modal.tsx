"use client"

import { useState } from "react"
import { X, CheckSquare, Clock, Bell } from "lucide-react"
import { createAgendaEntry } from "@/lib/api/agenda"
import type { AgendaEntryType, RecurrenceFrequency } from "@/lib/api/types/agenda"
import { statusClasses } from "@/lib/promoter/status-colors"
import { toInstant } from "@/lib/utils/date-input"

interface Props {
  onClose: () => void
  onCreated: () => void
  /** Si se indica, la tarea queda vinculada a ese evento (p. ej. desde la ficha de una producción). */
  linkedEvent?: { id: string }
  defaultDate?: string // YYYY-MM-DD, pre-rellena la fecha
}

const PRESET_COLORS = [
  "#000000", // negro
  "#EAB308", // amarillo (TASK)
  "#3B82F6", // azul (APPOINTMENT)
  "#F97316", // naranja (REMINDER)
  "#10B981", // verde
  "#8B5CF6", // morado
]

const TYPE_META: Record<AgendaEntryType, { label: string; icon: React.ElementType; defaultColor: string }> = {
  TASK:        { label: "Tarea",      icon: CheckSquare, defaultColor: "#EAB308" },
  APPOINTMENT: { label: "Cita",       icon: Clock,       defaultColor: "#3B82F6" },
  REMINDER:    { label: "Recordatorio", icon: Bell,      defaultColor: "#F97316" },
}

const REMINDER_OPTIONS = [
  { value: 15,  label: "15 min antes" },
  { value: 30,  label: "30 min antes" },
  { value: 60,  label: "1 hora antes" },
  { value: 120, label: "2 horas antes" },
  { value: 240, label: "4 horas antes" },
  { value: 1440,label: "1 día antes" },
]

const RECURRENCE_OPTIONS: { value: RecurrenceFrequency | "NONE"; label: string }[] = [
  { value: "NONE",    label: "Sin repetición" },
  { value: "DAILY",   label: "Diariamente" },
  { value: "WEEKLY",  label: "Semanalmente" },
  { value: "MONTHLY", label: "Mensualmente" },
]

export function AgendaEntryModal({ onClose, onCreated, defaultDate, linkedEvent }: Props) {
  const [type, setType] = useState<AgendaEntryType>("TASK")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [startDate, setStartDate] = useState(defaultDate ?? "")
  const [startTime, setStartTime] = useState("")
  const [endDate, setEndDate] = useState(defaultDate ?? "")
  const [endTime, setEndTime] = useState("")
  const [allDay, setAllDay] = useState(false)
  const [color, setColor] = useState(TYPE_META["TASK"].defaultColor)
  const [label, setLabel] = useState("")
  const [reminder, setReminder] = useState<number | "">("")
  const [recurrence, setRecurrence] = useState<RecurrenceFrequency | "NONE">("NONE")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleTypeChange(t: AgendaEntryType) {
    setType(t)
    setColor(TYPE_META[t].defaultColor)
  }

  function buildIso(date: string, time: string): string | null {
    if (!date) return null
    return toInstant(date, allDay || !time ? "00:00" : time)
  }

  function validate(): string | null {
    if (!title.trim()) return "El título es obligatorio"
    if ((type === "APPOINTMENT" || type === "REMINDER") && !startDate) {
      return `La fecha de inicio es obligatoria para ${TYPE_META[type].label.toLowerCase()}s`
    }
    return null
  }

  async function handleSave() {
    const err = validate()
    if (err) { setError(err); return }
    setSaving(true)
    setError(null)
    try {
      await createAgendaEntry({
        type,
        title: title.trim(),
        description: description.trim() || null,
        startAt: buildIso(startDate, startTime),
        endAt: type === "APPOINTMENT" ? buildIso(endDate, endTime) : null,
        allDay: allDay && type !== "REMINDER",
        color,
        label: label.trim() || null,
        reminderMinutesBefore: reminder !== "" ? Number(reminder) : null,
        recurrenceFrequency: recurrence !== "NONE" ? recurrence : null,
        recurrenceInterval: recurrence !== "NONE" ? 1 : null,
        ...(linkedEvent ? { linkedEntityType: "EVENT" as const, linkedEntityId: linkedEvent.id } : {}),
      })
      onCreated()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al guardar")
    } finally {
      setSaving(false)
    }
  }

  const TypeIcon = TYPE_META[type].icon

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border-2 border-black bg-white shadow-[8px_8px_0_0_#000]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
          <div className="flex items-center gap-2">
            <TypeIcon className="h-5 w-5 text-black" />
            <h2 className="text-xl font-black text-black">Nueva entrada</h2>
          </div>
          <button
            aria-label="Cerrar"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-black transition-colors hover:bg-black hover:text-white"
          >
            <X className="h-4 w-4 text-black" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-6 py-5 space-y-5">
          {/* Tipo */}
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-gray-600">Tipo</p>
            <div className="flex gap-2">
              {(Object.keys(TYPE_META) as AgendaEntryType[]).map((t) => {
                const Icon = TYPE_META[t].icon
                return (
                  <button
                    key={t}
                    onClick={() => handleTypeChange(t)}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-full border py-2 text-xs font-bold uppercase tracking-widest transition-all ${
                      type === t
                        ? "border-black bg-black text-white"
                        : "border-gray-200 bg-white text-gray-600 hover:border-black hover:text-black"
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {TYPE_META[t].label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Título */}
          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-widest text-gray-600">Título *</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Llamada con el recinto"
              maxLength={120}
              className="mt-1.5 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-black placeholder:text-gray-500 transition-all focus:border-black focus:outline-none"
            />
          </label>

          {/* Descripción */}
          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-widest text-gray-600">Descripción</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Opcional…"
              rows={2}
              className="mt-1.5 w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-black placeholder:text-gray-500 transition-all focus:border-black focus:outline-none"
            />
          </label>

          {/* Todo el día — oculto para REMINDER */}
          {type !== "REMINDER" && (
            <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3">
              <p className="text-sm font-bold text-black">Todo el día</p>
              <button
                aria-label="Todo el día"
                onClick={() => setAllDay(!allDay)}
                className={`relative h-6 w-11 rounded-full transition-colors ${allDay ? "bg-black" : "bg-gray-200"}`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${allDay ? "translate-x-5" : "translate-x-0"}`}
                />
              </button>
            </div>
          )}

          {/* Fecha inicio */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-widest text-gray-600">
                Fecha inicio {(type === "APPOINTMENT" || type === "REMINDER") ? "*" : ""}
              </span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-black transition-all focus:border-black focus:outline-none"
              />
            </label>
            {!allDay && (
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-widest text-gray-600">Hora</span>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-black transition-all focus:border-black focus:outline-none"
                />
              </label>
            )}
          </div>

          {/* Fecha fin — solo APPOINTMENT */}
          {type === "APPOINTMENT" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-widest text-gray-600">Fecha fin</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-black transition-all focus:border-black focus:outline-none"
                />
              </label>
              {!allDay && (
                <label className="block">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-gray-600">Hora fin</span>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-black transition-all focus:border-black focus:outline-none"
                  />
                </label>
              )}
            </div>
          )}

          {/* Color + Etiqueta */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-gray-600">Color</span>
              <div className="mt-1.5 flex items-center gap-2">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    style={{ backgroundColor: c }}
                    className={`h-7 w-7 rounded-full border-2 transition-all ${
                      color === c ? "border-black scale-110" : "border-transparent hover:scale-105"
                    }`}
                  />
                ))}
              </div>
            </div>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-widest text-gray-600">Etiqueta</span>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Ej: Contratos"
                maxLength={40}
                className="mt-1.5 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-black placeholder:text-gray-500 transition-all focus:border-black focus:outline-none"
              />
            </label>
          </div>

          {/* Recordatorio */}
          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-widest text-gray-600">
              Recordatorio por email
            </span>
            <select
              value={reminder}
              onChange={(e) => setReminder(e.target.value === "" ? "" : Number(e.target.value))}
              className="mt-1.5 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-black transition-all focus:border-black focus:outline-none"
            >
              <option value="">Sin recordatorio</option>
              {REMINDER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </label>

          {/* Repetición */}
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-gray-600">Repetición</span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {RECURRENCE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setRecurrence(opt.value)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold uppercase tracking-widest transition-all ${
                    recurrence === opt.value
                      ? "border-black bg-black text-white"
                      : "border-gray-200 bg-white text-gray-600 hover:border-black hover:text-black"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className={`rounded-2xl px-4 py-3 text-center text-xs font-bold ${statusClasses("error").soft} ${statusClasses("error").text}`}>
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 border-t border-gray-100 px-6 py-5">
          <button
            onClick={onClose}
            className="flex-1 rounded-full border-2 border-black bg-white py-3 text-sm font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !title.trim()}
            className="flex-1 rounded-full border-2 border-black bg-black py-3 text-sm font-bold uppercase tracking-widest text-white shadow-[3px_3px_0_0_#000] transition-all hover:shadow-[4px_4px_0_0_#000] disabled:opacity-40 disabled:shadow-none"
          >
            {saving ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  )
}
