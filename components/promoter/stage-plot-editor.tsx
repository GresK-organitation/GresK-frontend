"use client"

import { useRef, useState } from "react"
import { Trash2, RotateCcw, Plus } from "lucide-react"
import type { StageElementData } from "@/lib/api/types/rider"

// ── Element catalogue ─────────────────────────────────────────────────────────

const ELEMENT_TYPES: { type: string; label: string; icon: string }[] = [
  { type: "DRUM_KIT",   label: "Batería",     icon: "🥁" },
  { type: "GUITAR_AMP", label: "Amp guitarra", icon: "🎸" },
  { type: "BASS_AMP",   label: "Amp bajo",     icon: "🔊" },
  { type: "VOCAL_MIC",  label: "Micrófono",   icon: "🎤" },
  { type: "KEYBOARD",   label: "Teclado",      icon: "🎹" },
  { type: "PIANO",      label: "Piano",        icon: "🎼" },
  { type: "MONITOR",    label: "Monitor",      icon: "📢" },
  { type: "DI_BOX",     label: "DI Box",       icon: "🔌" },
  { type: "STAGE_BOX",  label: "Caja de escenario",    icon: "📦" },
  { type: "CUSTOM",     label: "Otro",       icon: "⭐" },
]

function iconForType(type: string): string {
  return ELEMENT_TYPES.find((e) => e.type === type)?.icon ?? "⭐"
}

function labelForType(type: string): string {
  return ELEMENT_TYPES.find((e) => e.type === type)?.label ?? type
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface PlacedElement extends StageElementData {
  elementId: string
}

interface StagePlotEditorProps {
  elements: StageElementData[]
  onChange: (elements: StageElementData[]) => void
}

// ── Component ─────────────────────────────────────────────────────────────────

export function StagePlotEditor({ elements, onChange }: StagePlotEditorProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const dragOffset = useRef({ x: 0, y: 0 })

  const placed = elements as PlacedElement[]

  function addElement(type: string) {
    const newEl: PlacedElement = {
      elementId: crypto.randomUUID(),
      type,
      xPercent: 50,
      yPercent: 50,
      rotationDegrees: 0,
      label: labelForType(type),
    }
    onChange([...placed, newEl])
  }

  function removeElement(id: string) {
    onChange(placed.filter((e) => e.elementId !== id))
  }

  function rotateElement(id: string) {
    onChange(
      placed.map((e) =>
        e.elementId === id
          ? { ...e, rotationDegrees: (e.rotationDegrees + 45) % 360 }
          : e
      )
    )
  }

  function updateLabel(id: string, label: string) {
    onChange(placed.map((e) => (e.elementId === id ? { ...e, label } : e)))
  }

  // ── Drag handling ─────────────────────────────────────────────────────────

  function onMouseDown(e: React.MouseEvent, id: string) {
    e.preventDefault()
    const el = placed.find((p) => p.elementId === id)
    if (!el || !stageRef.current) return

    const stageRect = stageRef.current.getBoundingClientRect()
    const elX = (el.xPercent / 100) * stageRect.width
    const elY = (el.yPercent / 100) * stageRect.height
    dragOffset.current = {
      x: e.clientX - stageRect.left - elX,
      y: e.clientY - stageRect.top - elY,
    }
    setDraggingId(id)

    function onMouseMove(ev: MouseEvent) {
      if (!stageRef.current) return
      const rect = stageRef.current.getBoundingClientRect()
      const xPercent = Math.min(100, Math.max(0,
        ((ev.clientX - rect.left - dragOffset.current.x) / rect.width) * 100
      ))
      const yPercent = Math.min(100, Math.max(0,
        ((ev.clientY - rect.top - dragOffset.current.y) / rect.height) * 100
      ))
      onChange(
        placed.map((p) => (p.elementId === id ? { ...p, xPercent, yPercent } : p))
      )
    }

    function onMouseUp() {
      setDraggingId(null)
      window.removeEventListener("mousemove", onMouseMove)
      window.removeEventListener("mouseup", onMouseUp)
    }

    window.addEventListener("mousemove", onMouseMove)
    window.addEventListener("mouseup", onMouseUp)
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-4">
      {/* Palette */}
      <div className="flex flex-wrap gap-2">
        {ELEMENT_TYPES.map((et) => (
          <button
            key={et.type}
            type="button"
            onClick={() => addElement(et.type)}
            className="flex items-center gap-1.5 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
          >
            <Plus className="h-3 w-3" />
            {et.icon} {et.label}
          </button>
        ))}
      </div>

      {/* Stage canvas */}
      <div className="border-2 border-dashed border-black/50 bg-[#F4F1EA] p-1">
        {/* Audience label */}
        <div className="py-1 text-center font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
          Público
        </div>

        {/* Stage area */}
        <div
          ref={stageRef}
          className="relative h-64 w-full select-none overflow-hidden border border-black bg-white"
          style={{ cursor: draggingId ? "grabbing" : "default" }}
        >
          {/* Stage label */}
          <div className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 font-mono text-[9px] font-bold uppercase tracking-widest text-black/55">
            Escenario
          </div>

          {placed.map((el) => (
            <div
              key={el.elementId}
              onMouseDown={(e) => onMouseDown(e, el.elementId)}
              className="absolute flex flex-col items-center gap-0.5 cursor-grab active:cursor-grabbing group"
              style={{
                left: `${el.xPercent}%`,
                top: `${el.yPercent}%`,
                transform: `translate(-50%, -50%) rotate(${el.rotationDegrees}deg)`,
                zIndex: draggingId === el.elementId ? 50 : 10,
              }}
            >
              {/* Element icon */}
              <div className="relative flex h-10 w-10 items-center justify-center bg-black text-xl">
                {iconForType(el.type)}

                {/* Controls (shown on hover) */}
                <div
                  className="absolute -top-7 left-1/2 -translate-x-1/2 hidden group-hover:flex items-center gap-1 bg-black px-1.5 py-0.5"
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <button
                    aria-label="Rotar 45°"
                    type="button"
                    onClick={() => rotateElement(el.elementId)}
                    className="text-white hover:text-[#FF3B00]"
                    title="Rotar 45°"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                  <button
                    aria-label="Eliminar elemento"
                    type="button"
                    onClick={() => removeElement(el.elementId)}
                    className="text-white hover:text-[#FF3B00]"
                    title="Eliminar"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {/* Label (editable on click, stop drag propagation) */}
              <input
                aria-label="Nombre del elemento"
                type="text"
                value={el.label ?? ""}
                onChange={(e) => updateLabel(el.elementId, e.target.value)}
                onMouseDown={(e) => e.stopPropagation()}
                className="w-16 border border-black bg-white text-center font-mono text-[9px] font-bold text-black outline-none"
                style={{ transform: `rotate(-${el.rotationDegrees}deg)` }}
              />
            </div>
          ))}

          {placed.length === 0 && (
            <div className="flex h-full items-center justify-center font-mono text-xs text-black/55">
              Añade elementos desde la paleta de arriba
            </div>
          )}
        </div>

        {/* Artist side label */}
        <div className="py-1 text-center font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
          Fondo escenario
        </div>
      </div>

      {placed.length > 0 && (
        <p className="font-mono text-[11px] text-black/65">
          Arrastra los elementos para posicionarlos. Pasa el cursor por encima para rotar o eliminar.
        </p>
      )}
    </div>
  )
}
