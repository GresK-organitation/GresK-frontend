"use client"

import { useEffect, useState } from "react"
import { Search, MapPin, Building2 } from "lucide-react"
import { createVenue, getVenue, searchVenues } from "@/lib/api/venue"
import type { VenueResponse, VenueSearchResult } from "@/lib/api/types/venue"

/**
 * Buscador de recintos con autocompletado (`/venues/search`) para evitar duplicados
 * en el catálogo compartido — usado tanto al registrar un recinto desde cero
 * (/promoter/venues) como al crear uno rápido dentro del alta de un show.
 * Si el resultado elegido ya está en el catálogo, resuelve directo a ese venue
 * sin crear nada; si no, precarga un formulario de confirmación con sus datos
 * (incluido el externalPlaceId) antes de darlo de alta.
 */
export function VenueSearchCreate({
  onCancel,
  onCreated,
}: {
  onCancel: () => void
  onCreated: (v: VenueResponse) => void
}) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<VenueSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [candidate, setCandidate] = useState<VenueSearchResult | null>(null)
  const [manual, setManual] = useState(false)
  const [resolving, setResolving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); return }
    let cancelled = false
    setSearching(true)
    const t = setTimeout(() => {
      searchVenues(query.trim())
        .then((r) => { if (!cancelled) setResults(r) })
        .catch(() => { if (!cancelled) setResults([]) })
        .finally(() => { if (!cancelled) setSearching(false) })
    }, 300)
    return () => { cancelled = true; clearTimeout(t) }
  }, [query])

  async function pickResult(r: VenueSearchResult) {
    setError(null)
    if (r.alreadyInCatalog && r.existingVenueId) {
      setResolving(true)
      try {
        const venue = await getVenue(r.existingVenueId)
        onCreated(venue)
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error al cargar el recinto")
      } finally {
        setResolving(false)
      }
      return
    }
    setCandidate(r)
  }

  if (manual) {
    return <ManualVenueForm onCancel={() => setManual(false)} onCreated={onCreated} />
  }

  if (candidate) {
    return (
      <ConfirmCandidateForm
        candidate={candidate}
        onCancel={() => setCandidate(null)}
        onCreated={onCreated}
      />
    )
  }

  return (
    <div>
      <div className="flex items-center gap-2 border border-black bg-white p-3 focus-within:bg-[#F4F1EA]">
        <Search className="h-4 w-4 shrink-0 text-black/60" />
        <input
          aria-label="Busca el recinto por nombre o dirección"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Busca el recinto por nombre o dirección…"
          className="flex-1 bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/55"
        />
      </div>

      {searching && <p className="mt-2 font-mono text-[11px] text-black/60">Buscando…</p>}
      {error && <p className="mt-2 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">{error}</p>}

      {results.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {results.map((r) => (
            <li key={r.externalPlaceId}>
              <button
                type="button"
                disabled={resolving}
                onClick={() => pickResult(r)}
                className="flex w-full items-start gap-3 border border-black bg-white p-3 text-left transition-colors hover:bg-[#F4F1EA] disabled:opacity-50"
              >
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-black/60" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-black">{r.name}</p>
                  <p className="truncate font-mono text-[11px] text-black/60">{r.street}, {r.city}</p>
                </div>
                {r.alreadyInCatalog && (
                  <span className="shrink-0 bg-black px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-white">En catálogo</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={() => setManual(true)}
        className="mt-3 font-mono text-xs font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-[#c42e00]"
      >
        No aparece — añadir manualmente
      </button>
      <div className="mt-4">
        <button
          onClick={onCancel}
          className="border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
        >
          Cancelar
        </button>
      </div>
    </div>
  )
}

function ConfirmCandidateForm({
  candidate,
  onCancel,
  onCreated,
}: {
  candidate: VenueSearchResult
  onCancel: () => void
  onCreated: (v: VenueResponse) => void
}) {
  const [name, setName] = useState(candidate.name)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleConfirm() {
    if (!name.trim()) return
    setSaving(true)
    setError(null)
    try {
      const venue = await createVenue({
        name: name.trim(),
        street: candidate.street,
        city: candidate.city,
        country: candidate.country,
        latitude: candidate.latitude,
        longitude: candidate.longitude,
        externalPlaceId: candidate.externalPlaceId,
      })
      onCreated(venue)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al registrar el recinto")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <label className="block border border-black/30 bg-[#F4F1EA] p-3">
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Nombre del recinto</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 w-full bg-transparent text-sm font-semibold text-black focus:outline-none"
        />
        <p className="mt-2 flex items-center gap-1.5 font-mono text-[11px] text-black/60">
          <MapPin className="h-3 w-3 shrink-0" />
          {candidate.street}, {candidate.city}, {candidate.country}
        </p>
      </label>
      {error && <p className="mt-3 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">{error}</p>}
      <div className="mt-4 flex gap-3">
        <button
          onClick={onCancel}
          className="border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
        >
          Volver
        </button>
        <button
          onClick={handleConfirm}
          disabled={!name.trim() || saving}
          className="border border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
        >
          {saving ? "Añadiendo…" : "Añadir al catálogo"}
        </button>
      </div>
    </div>
  )
}

// Fallback cuando el recinto no aparece en el buscador (p.ej. sin cobertura de Places).
function ManualVenueForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void
  onCreated: (v: VenueResponse) => void
}) {
  const [name, setName] = useState("")
  const [street, setStreet] = useState("")
  const [city, setCity] = useState("")
  const [country, setCountry] = useState("España")
  const [latitude, setLatitude] = useState("")
  const [longitude, setLongitude] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const valid =
    name.trim() && street.trim() && city.trim() && country.trim() &&
    latitude.trim() && longitude.trim() && !Number.isNaN(Number(latitude)) && !Number.isNaN(Number(longitude))

  async function handleSubmit() {
    if (!valid) return
    setSaving(true)
    setError(null)
    try {
      const venue = await createVenue({
        name, street, city, country,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
      })
      onCreated(venue)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al registrar el recinto")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <MiniField label="Nombre"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Sala Apolo" className={inputCls} /></MiniField>
        <MiniField label="Ciudad"><input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Barcelona" className={inputCls} /></MiniField>
        <MiniField label="Dirección" className="sm:col-span-2"><input value={street} onChange={(e) => setStreet(e.target.value)} placeholder="Carrer Nou de la Rambla, 113" className={inputCls} /></MiniField>
        <MiniField label="País"><input value={country} onChange={(e) => setCountry(e.target.value)} className={inputCls} /></MiniField>
        <MiniField label="Latitud"><input value={latitude} onChange={(e) => setLatitude(e.target.value)} placeholder="41.375" className={inputCls} /></MiniField>
        <MiniField label="Longitud"><input value={longitude} onChange={(e) => setLongitude(e.target.value)} placeholder="2.169" className={inputCls} /></MiniField>
      </div>
      {error && <p className="mt-3 font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">{error}</p>}
      <div className="mt-4 flex gap-3">
        <button
          onClick={onCancel}
          className="border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
        >
          Volver
        </button>
        <button
          onClick={handleSubmit}
          disabled={!valid || saving}
          className="border border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
        >
          {saving ? "Guardando…" : "Registrar"}
        </button>
      </div>
    </div>
  )
}

const inputCls = "w-full bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/55"

function MiniField({
  label,
  children,
  className = "",
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <label className={`block ${className}`}>
      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">{label}</span>
      <span className="mt-1.5 block border border-black bg-white p-3 focus-within:bg-[#F4F1EA]">
        {children}
      </span>
    </label>
  )
}
