"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import {
  Camera,
  Upload,
  CheckCircle2,
  AlertTriangle,
  X,
  ChevronUp,
  ChevronDown,
} from "lucide-react"
import { setShowListingDraft } from "@/lib/api/show"
import type { ShowResponse, ShowGenre } from "@/lib/api/types/show"
import { getEvent } from "@/lib/api/event"
import type { EventResponse } from "@/lib/api/types/event"
import { getMyArtists, getRecentArtists } from "@/lib/api/artist"
import type { RecentArtist } from "@/lib/api/types/artist"
import { ApiError, fieldError } from "@/lib/api/client"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, EDITORIAL_INPUT, editorialTabClass } from "@/components/ui/editorial"
import { loadFailed } from "@/lib/toast"

const GENRES: { label: string; value: ShowGenre }[] = [
  { label: "Rock", value: "ROCK" }, { label: "Indie", value: "INDIE" }, { label: "Pop", value: "POP" },
  { label: "Electrónica", value: "ELECTRONIC" }, { label: "Techno", value: "TECHNO" }, { label: "House", value: "HOUSE" },
  { label: "Jazz", value: "JAZZ" }, { label: "Hip-Hop", value: "HIP_HOP" }, { label: "Metal", value: "METAL" },
  { label: "Trap", value: "TRAP" }, { label: "Reggaeton", value: "REGGAETON" }, { label: "Flamenco", value: "FLAMENCO" },
  { label: "R&B", value: "R_AND_B" }, { label: "Punk", value: "PUNK" }, { label: "Latin Jazz", value: "LATIN_JAZZ" },
  { label: "Clásica", value: "CLASSICAL" }, { label: "Sorpresa", value: "SURPRISE" },
]

interface SelectedArtist {
  id: string
  name: string
  imageUrl: string | null
}

// Compartida por /promoter/new-event y /promoter/shows/[id] — misma lógica de
// guardado (setShowListingDraft), multi-género, multi-artista con reordenamiento
// y precarga de dirección desde show.venueBooking cuando ya hay recinto asignado.
export function ListingSection({
  show,
  onShowUpdate,
}: {
  show: ShowResponse | null
  onShowUpdate: (s: ShowResponse) => void
}) {
  const eventId = show?.linkedMarketplaceEventId ?? null

  const [loaded, setLoaded] = useState(false)
  const [open, setOpen] = useState(!eventId)
  const [genres, setGenres] = useState<ShowGenre[]>([])
  const [description, setDescription] = useState("")
  const [price, setPrice] = useState("")
  const [totalCapacity, setTotalCapacity] = useState("")
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [selectedArtists, setSelectedArtists] = useState<SelectedArtist[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [capacityError, setCapacityError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const prechargedFromVenue = useRef(false)

  // Carga la ficha existente (si ya hay un Event vinculado) — fuente de verdad.
  useEffect(() => {
    if (loaded) return
    if (!eventId) { setLoaded(true); return }
    getEvent(eventId).then((e: EventResponse) => {
      setGenres((e.genres as ShowGenre[]) ?? [])
      setDescription(e.description ?? "")
      setPrice(String(e.amount ?? ""))
      setTotalCapacity(String(e.totalCapacity ?? ""))
      setCoverPreview(e.coverImageUrl)
      setSelectedArtists(e.artists ?? [])
      prechargedFromVenue.current = true
    }).catch(loadFailed("los datos de la ficha de venta")).finally(() => setLoaded(true))
  }, [eventId, loaded])

  // Si todavía no hay Event, precarga el aforo desde el recinto ya asignado al show.
  useEffect(() => {
    if (prechargedFromVenue.current || eventId) return
    const vb = show?.venueBooking
    if (!vb) return
    prechargedFromVenue.current = true
    setTotalCapacity((prev) => prev || String(vb.confirmedCapacity))
  }, [eventId, show?.venueBooking])

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setCoverFile(file)
    const reader = new FileReader()
    reader.onload = () => setCoverPreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  function toggleGenre(g: ShowGenre) {
    setGenres((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]))
  }

  const hasVenue = !!show?.venueBooking
  const valid =
    hasVenue && genres.length > 0 && price.trim().length > 0 && totalCapacity.trim().length > 0

  async function handleSave() {
    if (!show || !valid) return
    setSaving(true)
    setError(null)
    setCapacityError(null)
    setSaved(false)
    try {
      const updatedShow = await setShowListingDraft(show.id, {
        genres,
        ticketPrice: parseFloat(price) || 0,
        currency: "EUR",
        totalCapacity: parseInt(totalCapacity, 10) || 0,
        description: description || undefined,
        artistIds: selectedArtists.length > 0 ? selectedArtists.map((a) => a.id) : undefined,
      }, coverFile ?? undefined)
      onShowUpdate(updatedShow)
      if (updatedShow.linkedMarketplaceEventId) {
        const refreshed = await getEvent(updatedShow.linkedMarketplaceEventId)
        setCoverPreview(refreshed.coverImageUrl)
      }
      setSaved(true)
      setOpen(false)
    } catch (e) {
      const capacity = e instanceof ApiError && e.code === "VENUE_CAPACITY_EXCEEDED"
        ? e.message
        : fieldError(e, "totalCapacity")
      if (capacity) {
        setCapacityError(capacity)
      } else {
        setError(e instanceof Error ? e.message : "Error al guardar la ficha")
      }
    } finally {
      setSaving(false)
    }
  }

  if (!show) {
    return (
      <section className={`mb-6 border-dashed p-6 ${EDITORIAL_CARD}`}>
        <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black/60">Ficha de venta pública</h2>
        <p className="mt-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Guarda antes los datos básicos del show.</p>
      </section>
    )
  }

  if (!loaded) return null

  const isComplete = !!eventId

  return (
    <section className={`mb-6 p-6 ${EDITORIAL_CARD}`}>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-4 text-left">
        <div>
          <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">
            <span className="text-[#c42e00]">{"//"}</span> {isComplete ? "Editar ficha de venta pública" : "Completar ficha de venta pública"}
          </h2>
          <p className="mt-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
            Géneros, artistas, precio, aforo, ubicación y cartel — crea o actualiza el listado del marketplace en borrador.
          </p>
        </div>
        <span className="shrink-0 font-mono text-xs font-bold uppercase tracking-widest text-black">{open ? "Ocultar" : "Mostrar"}</span>
      </button>

      {open && (
        <div className="mt-5 space-y-4">
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Géneros</span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {GENRES.map((g) => (
                <button
                  key={g.value}
                  onClick={() => toggleGenre(g.value)}
                  className={editorialTabClass(genres.includes(g.value))}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <ArtistSelector selected={selectedArtists} onChange={setSelectedArtists} />

          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Dirección</span>
            {hasVenue ? (
              <p className="mt-1.5 border border-black bg-[#F4F1EA] p-3 font-mono text-xs font-bold text-black">
                {show?.venueBooking?.venueName}
                {show?.venueBooking?.street && ` — ${show.venueBooking.street}, ${show.venueBooking.city}`}
              </p>
            ) : (
              <p className="mt-1.5 flex items-center gap-1.5 border border-[#FF3B00] p-3 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Asigna antes un recinto al show en el apartado &quot;Recinto y aforo&quot; — la dirección del listado se hereda de ahí.
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Precio de entrada (€)</span>
              <input type="number" min="0" step="0.5" value={price} onChange={(e) => setPrice(e.target.value)} className={`mt-1.5 ${EDITORIAL_INPUT}`} />
            </label>
            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Aforo a la venta</span>
              <input type="number" min="0" value={totalCapacity} onChange={(e) => setTotalCapacity(e.target.value)} className={`mt-1.5 ${EDITORIAL_INPUT} ${capacityError ? "border-[#FF3B00]" : ""}`} />
              {capacityError && (
                <p className="mt-1.5 flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#c42e00]">
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  {capacityError}
                </p>
              )}
            </label>
          </div>

          <label className="block">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Descripción</span>
            <textarea value={description} onChange={(e) => setDescription(e.target.value.slice(0, 600))} rows={3} className={`mt-1.5 resize-none ${EDITORIAL_INPUT}`} />
          </label>

          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">Cartel</span>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
            {coverPreview ? (
              <div className="mt-1.5 flex items-center gap-3">
                <Image src={coverPreview} alt="Cartel" width={64} height={64} className="h-16 w-16 border border-black object-cover grayscale" />
                <button onClick={() => fileInputRef.current?.click()} className={EDITORIAL_BTN}>
                  <Upload className="h-3 w-3" />
                  Reemplazar
                </button>
              </div>
            ) : (
              <button onClick={() => fileInputRef.current?.click()} className={`mt-1.5 ${EDITORIAL_BTN}`}>
                <Camera className="h-3 w-3" />
                Subir cartel
              </button>
            )}
          </div>

          {error && <p className="mt-1 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">[ ! ] {error}</p>}
          {saved && <p className="mt-1 flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-widest text-black"><CheckCircle2 className="h-3.5 w-3.5" />Ficha guardada</p>}

          <button onClick={handleSave} disabled={saving || !valid} className={EDITORIAL_BTN_INVERSE}>
            {saving ? "Guardando…" : "Guardar ficha"}
          </button>
        </div>
      )}
    </section>
  )
}

// ── Selector de artistas: búsqueda en cartera + recientes + orden de cartel ──

function ArtistSelector({
  selected,
  onChange,
}: {
  selected: SelectedArtist[]
  onChange: (artists: SelectedArtist[]) => void
}) {
  const [query, setQuery] = useState("")
  const [myArtists, setMyArtists] = useState<{ id: string; name: string; imageUrl: string }[]>([])
  const [recentArtists, setRecentArtists] = useState<RecentArtist[]>([])

  useEffect(() => {
    getMyArtists().then((artists) => setMyArtists(artists.map((a) => ({ id: a.id, name: a.name, imageUrl: a.imageUrl })))).catch(loadFailed("los artistas"))
    getRecentArtists().then(setRecentArtists).catch(loadFailed("los artistas recientes"))
  }, [])

  const filtered = query.trim()
    ? myArtists.filter((a) => a.name.toLowerCase().includes(query.toLowerCase()) && !selected.some((s) => s.id === a.id))
    : []
  const recentSuggestions = recentArtists.filter((r) => !selected.some((s) => s.id === r.id)).slice(0, 6)

  function addArtist(a: SelectedArtist) {
    if (selected.some((s) => s.id === a.id)) return
    onChange([...selected, a])
    setQuery("")
  }
  function removeArtist(id: string) {
    onChange(selected.filter((a) => a.id !== id))
  }
  function moveArtist(idx: number, dir: -1 | 1) {
    const target = idx + dir
    if (target < 0 || target >= selected.length) return
    const next = [...selected]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    onChange(next)
  }

  return (
    <div>
      <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
        Artistas {selected.length > 0 && "— cabeza de cartel primero"}
      </label>

      {selected.length > 0 && (
        <div className="mt-1.5 space-y-1.5">
          {selected.map((a, idx) => (
            <div key={a.id} className="flex items-center gap-2 border border-black bg-white p-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center bg-black font-mono text-[11px] font-bold text-white">
                {idx + 1}
              </span>
              <span className="min-w-0 flex-1 truncate font-sans text-sm font-black uppercase text-black">{a.name}</span>
              <button aria-label={`Subir a ${a.name}`} onClick={() => moveArtist(idx, -1)} disabled={idx === 0} className="text-black/65 hover:text-[#c42e00] disabled:opacity-30">
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button aria-label={`Bajar a ${a.name}`} onClick={() => moveArtist(idx, 1)} disabled={idx === selected.length - 1} className="text-black/65 hover:text-[#c42e00] disabled:opacity-30">
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <button aria-label={`Quitar a ${a.name}`} onClick={() => removeArtist(a.id)} className="text-black/65 hover:text-[#c42e00]">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="relative mt-1.5">
        <input
          aria-label="Buscar en tu cartera de artistas"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar en tu cartera de artistas…"
          className={EDITORIAL_INPUT}
        />
        {filtered.length > 0 && (
          <ul className="absolute z-10 mt-1 w-full border border-black bg-white">
            {filtered.slice(0, 6).map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onMouseDown={() => addArtist(a)}
                  className="w-full px-4 py-2.5 text-left font-mono text-xs font-bold uppercase tracking-widest text-black hover:bg-black hover:text-white"
                >
                  {a.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {recentSuggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {recentSuggestions.map((r) => (
            <button
              key={r.id}
              onClick={() => addArtist(r)}
              className="border border-black bg-white px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
            >
              + {r.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
