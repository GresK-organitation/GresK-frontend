"use client"

import { errorMessage, toast } from "@/lib/toast"
import { useState } from "react"
import { Plus, Loader2 } from "lucide-react"
import { RIDER_ITEM_CATEGORY_LABELS } from "@/lib/api/rider"
import type { RiderItemCategory, CreateRiderLineItemPayload } from "@/lib/api/types/rider"

/** Lo que se pide más a menudo en cada categoría: se ofrece al escribir. */
const SUGGESTIONS: Record<RiderItemCategory, string[]> = {
  SOUND_PA: ["Mesa FOH digital", "Sistema PA con subwoofers", "Monitores de escenario (wedge)", "Sistema in-ear", "Caja de inyección (DI)"],
  MICROPHONE: ["Micrófono vocal dinámico", "Micrófono inalámbrico", "Juego de micros de batería", "Pies de micro"],
  BACKLINE: ["Batería completa", "Amplificador de guitarra", "Amplificador de bajo con pantalla", "Mesa de mezclas DJ", "Reproductores CDJ", "Teclado con soporte"],
  LIGHTING: ["Focos frontales", "Cabezas móviles", "Máquina de humo", "Técnico de luces"],
  STAGE: ["Tarima de batería", "Tarima para teclados", "Moqueta", "Cortina de fondo"],
  CATERING: ["Agua mineral en escenario", "Comida caliente", "Fruta y snacks", "Café y té", "Cervezas y refrescos"],
  DRESSING_ROOM: ["Camerino privado con llave", "Toallas", "Espejo de cuerpo entero", "Ducha", "Wifi"],
  DIET: ["Menú vegetariano", "Menú vegano", "Sin gluten", "Alergia a frutos secos"],
  ACCOMMODATION: ["Habitación individual", "Habitación doble", "Desayuno incluido", "Salida tardía del hotel"],
  TRANSPORT: ["Traslado aeropuerto - hotel", "Traslado hotel - sala", "Aparcamiento junto a la carga", "Furgoneta para el equipo"],
  OTHER: ["Pases de acceso", "Mesa de merchandising", "Tomas de corriente adicionales"],
}

interface RiderLineItemAddFormProps {
  categories: RiderItemCategory[]
  onAdd: (payload: CreateRiderLineItemPayload) => Promise<void>
}

export function RiderLineItemAddForm({ categories, onAdd }: RiderLineItemAddFormProps) {
  const [category, setCategory] = useState<RiderItemCategory>(categories[0])
  const [description, setDescription] = useState("")
  const [quantity, setQuantity] = useState("1")
  const [required, setRequired] = useState(true)
  const [brand, setBrand] = useState("")
  const [model, setModel] = useState("")
  const [notes, setNotes] = useState("")
  const [saving, setSaving] = useState(false)

  async function handleAdd() {
    if (!description.trim()) return
    setSaving(true)
    try {
      const qty = parseInt(quantity, 10)
      await onAdd({
        category,
        description,
        quantity: isNaN(qty) ? 1 : qty,
        required,
        attributes: { ...(brand ? { brand } : {}), ...(model ? { model } : {}) },
        notes: notes || null,
      })
      setDescription("")
      setQuantity("1")
      setRequired(true)
      setBrand("")
      setModel("")
      setNotes("")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo añadir el ítem"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3 border border-dashed border-black/40 p-4">
      <div className="flex items-center gap-3">
        <select
          aria-label="Categoría"
          value={category}
          onChange={(e) => setCategory(e.target.value as RiderItemCategory)}
          className="border border-black bg-white px-3 py-1.5 font-mono font-mono text-xs font-bold text-black outline-none focus:bg-[#F4F1EA]"
        >
          {categories.map((c) => (
            <option key={c} value={c}>{RIDER_ITEM_CATEGORY_LABELS[c]}</option>
          ))}
        </select>
        <label className="flex cursor-pointer items-center gap-1.5 font-mono text-xs text-black/70">
          <input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} className="accent-black" />
          Obligatorio
        </label>
      </div>

      <input
        type="text"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="¿Qué se necesita? Escribe o elige una sugerencia *"
        aria-label="Qué se necesita"
        list={`rider-suggestions-${category}`}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void handleAdd() } }}
        className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
      />

      <datalist id={`rider-suggestions-${category}`}>
        {SUGGESTIONS[category].map((s) => <option key={s} value={s} />)}
      </datalist>

      <div className="grid grid-cols-3 gap-3">
        <input
          aria-label="Cantidad"
          type="number"
          min={1}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="Cantidad"
          className="border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
        />
        <input
          aria-label="Marca"
          type="text"
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          placeholder="Marca"
          className="border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
        />
        <input
          aria-label="Modelo"
          type="text"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          placeholder="Modelo"
          className="border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
        />
      </div>

      <input
        aria-label="Notas"
        type="text"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Notas"
        className="w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
      />

      <button
        type="button"
        onClick={handleAdd}
        disabled={saving || !description.trim()}
        className="flex items-center gap-1.5 border border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
      >
        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
        Añadir ítem
      </button>
    </div>
  )
}
