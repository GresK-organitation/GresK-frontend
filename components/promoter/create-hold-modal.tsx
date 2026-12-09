"use client"

import { useEffect, useState } from "react"
import { X, Plus, Trash2, AlertTriangle } from "lucide-react"
import {
  createHold,
  checkExclusivity,
  type HoldLevel,
  type MilestoneBlueprint,
  type ExclusivityConflict,
} from "@/lib/api/bookings"
import { getMyArtists } from "@/lib/api/artist"
import { getVenues, type VenueResponse } from "@/lib/api/venues"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, editorialTabClass } from "@/components/ui/editorial"
import { ApiException } from "@/lib/api/client"
import type { PromoterArtist } from "@/lib/mock-data"
import { loadFailed } from "@/lib/toast"

interface Props {
  onClose: () => void
  onCreated: () => void
  /** Preselecciona el recinto cuando el modal se abre desde la ficha de un recinto. */
  initialVenueId?: string
}

const CUSTOM_VENUE_VALUE = "__custom__"

const HOLD_LEVEL_LABEL: Record<HoldLevel, string> = {
  HOLD_1: "Opción 1",
  HOLD_2: "Opción 2",
}

const DEFAULT_MILESTONES: MilestoneBlueprint[] = [
  { type: "PAYMENT", title: "Depósito inicial", offsetDays: -30 },
  { type: "RIDER_SUBMISSION", title: "Envío de rider", offsetDays: -14 },
]

export function CreateHoldModal({ onClose, onCreated, initialVenueId }: Props) {
  const [artists, setArtists] = useState<PromoterArtist[]>([])
  const [artistId, setArtistId] = useState("")

  const [venues, setVenues] = useState<VenueResponse[]>([])
  const [venuesLoaded, setVenuesLoaded] = useState(false)
  const [selectedVenueId, setSelectedVenueId] = useState<string>(initialVenueId ?? "")
  const [customVenueName, setCustomVenueName] = useState("")
  const [customCountry, setCustomCountry] = useState("")
  const [customCity, setCustomCity] = useState("")
  const [region, setRegion] = useState("")

  const [eventDate, setEventDate] = useState("")
  const [holdLevel, setHoldLevel] = useState<HoldLevel>("HOLD_1")
  const [holdExpiresAt, setHoldExpiresAt] = useState("")

  const [milestones, setMilestones] = useState<MilestoneBlueprint[]>(DEFAULT_MILESTONES)

  const [daysBefore, setDaysBefore] = useState(15)
  const [daysAfter, setDaysAfter] = useState(15)
  const [radiusKm, setRadiusKm] = useState("")

  const [conflicts, setConflicts] = useState<ExclusivityConflict[]>([])
  const [checkingConflicts, setCheckingConflicts] = useState(false)
  const [forceIgnoreConflicts, setForceIgnoreConflicts] = useState(false)

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getMyArtists().then(setArtists).catch(loadFailed("los artistas"))
    getVenues().then(setVenues).catch(loadFailed("las salas")).finally(() => setVenuesLoaded(true))
  }, [])

  const isCustomVenue = selectedVenueId === CUSTOM_VENUE_VALUE
  const catalogVenue = venues.find((v) => v.id === selectedVenueId) ?? null

  const venueId = catalogVenue ? catalogVenue.id : null
  const venueName = catalogVenue ? catalogVenue.name : customVenueName
  const country = catalogVenue ? catalogVenue.address.country : customCountry
  const city = catalogVenue ? catalogVenue.address.city : customCity

  // Preview de conflictos de exclusividad al cambiar artista/venue/fecha.
  useEffect(() => {
    if (!artistId || !venueName.trim() || !country.trim() || !city.trim() || !eventDate) {
      setConflicts([])
      return
    }
    const timer = setTimeout(async () => {
      setCheckingConflicts(true)
      try {
        const result = await checkExclusivity({
          artistId,
          venue: {
            venueId,
            venueName: venueName.trim(),
            country: country.trim(),
            region: region.trim() || null,
            city: city.trim(),
            radiusKm: radiusKm ? Number(radiusKm) : null,
          },
          eventDate,
          exclusivity: {
            country: country.trim(),
            region: region.trim() || null,
            city: city.trim() || null,
            radiusKm: radiusKm ? Number(radiusKm) : null,
            daysBefore,
            daysAfter,
          },
        })
        setConflicts(result.hasConflicts ? result.conflicts : [])
      } catch {
        // no bloquear el formulario si el preview falla
      } finally {
        setCheckingConflicts(false)
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [artistId, venueId, venueName, country, region, city, eventDate, radiusKm, daysBefore, daysAfter])

  function updateMilestone(index: number, patch: Partial<MilestoneBlueprint>) {
    setMilestones((prev) => prev.map((m, i) => (i === index ? { ...m, ...patch } : m)))
  }

  function addMilestone() {
    setMilestones((prev) => [...prev, { type: "OTHER", title: "", offsetDays: -7 }])
  }

  function removeMilestone(index: number) {
    setMilestones((prev) => prev.filter((_, i) => i !== index))
  }

  function validate(): string | null {
    if (!artistId) return "Selecciona un artista"
    if (!selectedVenueId) return "Selecciona un recinto"
    if (!venueName.trim() || !country.trim() || !city.trim()) return "Completa los datos del recinto"
    if (!eventDate) return "La fecha del evento es obligatoria"
    if (!holdExpiresAt) return "La fecha de expiración del hold es obligatoria"
    if (new Date(holdExpiresAt) <= new Date()) return "La fecha de expiración debe ser futura"
    return null
  }

  async function handleSave() {
    const err = validate()
    if (err) { setError(err); return }
    if (conflicts.length > 0 && !forceIgnoreConflicts) {
      setError("Hay conflictos de exclusividad — marca \"Forzar de todas formas\" para continuar")
      return
    }
    setSaving(true)
    setError(null)
    try {
      await createHold({
        artistId,
        venue: {
          venueId,
          venueName: venueName.trim(),
          country: country.trim(),
          region: region.trim() || null,
          city: city.trim(),
          radiusKm: radiusKm ? Number(radiusKm) : null,
        },
        eventDate,
        holdLevel,
        holdExpiresAt,
        milestoneBlueprints: milestones.filter((m) => m.title.trim()),
        exclusivity: {
          country: country.trim(),
          region: region.trim() || null,
          city: city.trim() || null,
          radiusKm: radiusKm ? Number(radiusKm) : null,
          daysBefore,
          daysAfter,
        },
        forceIgnoreConflicts,
      })
      onCreated()
    } catch (e) {
      if (e instanceof ApiException && e.status === 409) {
        setError("Conflicto de exclusividad detectado — marca \"Forzar de todas formas\" para continuar")
      } else {
        setError(e instanceof Error ? e.message : "Error al crear la reserva")
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-lg border-2 border-black bg-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-black px-6 py-5">
          <h2 className="font-sans text-xl font-black uppercase tracking-tight text-black">Nueva reserva de fecha</h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center border-2 border-black transition-colors hover:bg-black hover:text-white"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-6 py-5 space-y-5">
          {/* Artista */}
          <div>
            <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Artista *</label>
            <select
              value={artistId}
              onChange={(e) => setArtistId(e.target.value)}
              className="mt-1.5 w-full px-4 py-3 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            >
              <option value="">Selecciona artista...</option>
              {artists.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </div>

          {/* Recinto */}
          <div>
            <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Recinto *</label>
            <select
              value={selectedVenueId}
              onChange={(e) => setSelectedVenueId(e.target.value)}
              className="mt-1.5 w-full px-4 py-3 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            >
              <option value="">
                {venuesLoaded ? "Selecciona un recinto..." : "Cargando recintos..."}
              </option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>{v.name} — {v.address.city}</option>
              ))}
              <option value={CUSTOM_VENUE_VALUE}>Recinto no catalogado…</option>
            </select>
            <p className="mt-1.5 font-mono text-[11px] text-black/65">
              Al elegir un recinto del catálogo, el hold queda enlazado a su ficha
              (aforos, curfew, licencias) y aparecerá en su listado de reservas.
            </p>

            {isCustomVenue && (
              <div className="mt-2 space-y-2">
                <input
                  type="text"
                  value={customVenueName}
                  onChange={(e) => setCustomVenueName(e.target.value)}
                  placeholder="Nombre del recinto"
                  className="w-full px-4 py-3 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={customCountry}
                    onChange={(e) => setCustomCountry(e.target.value)}
                    placeholder="País"
                    className="w-full px-4 py-2.5 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
                  />
                  <input
                    type="text"
                    value={customCity}
                    onChange={(e) => setCustomCity(e.target.value)}
                    placeholder="Ciudad"
                    className="w-full px-4 py-2.5 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
                  />
                </div>
              </div>
            )}

            <input
              type="text"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              placeholder="Región / provincia (opcional, para exclusividad)"
              className="mt-2 w-full px-4 py-2.5 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
            />
          </div>

          {/* Fecha del evento + nivel de hold */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Fecha del evento *</label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1.5 w-full px-4 py-3 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Nivel</label>
              <div className="mt-1.5 flex gap-2">
                {(Object.keys(HOLD_LEVEL_LABEL) as HoldLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setHoldLevel(lvl)}
                    className={`flex-1 ${editorialTabClass(holdLevel === lvl)}`}
                  >
                    {HOLD_LEVEL_LABEL[lvl]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Expiración del hold */}
          <div>
            <label className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              El hold expira el *
            </label>
            <input
              type="date"
              value={holdExpiresAt}
              onChange={(e) => setHoldExpiresAt(e.target.value)}
              className="mt-1.5 w-full px-4 py-3 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            />
          </div>

          {/* Exclusividad */}
          <div>
            <p className="mb-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              Exclusividad territorial
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/65">Días antes</label>
                <input
                  type="number"
                  min={0}
                  value={daysBefore}
                  onChange={(e) => setDaysBefore(Number(e.target.value))}
                  className="mt-1 w-full px-3 py-2 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                />
              </div>
              <div>
                <label className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/65">Días después</label>
                <input
                  type="number"
                  min={0}
                  value={daysAfter}
                  onChange={(e) => setDaysAfter(Number(e.target.value))}
                  className="mt-1 w-full px-3 py-2 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                />
              </div>
              <div>
                <label className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/65">Radio (km)</label>
                <input
                  type="number"
                  min={0}
                  value={radiusKm}
                  onChange={(e) => setRadiusKm(e.target.value)}
                  placeholder="—"
                  className="mt-1 w-full px-3 py-2 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
                />
              </div>
            </div>

            {checkingConflicts && (
              <p className="mt-2 font-mono text-[11px] text-black/65">Comprobando conflictos...</p>
            )}

            {conflicts.length > 0 && (
              <div className="mt-3 border-2 border-[#FF3B00] bg-white p-4">
                <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Conflictos de exclusividad detectados
                </div>
                <ul className="mt-2 space-y-1 font-mono text-[11px] text-black/70">
                  {conflicts.map((c) => (
                    <li key={c.bookingId}>
                      {c.artistName} — {c.venueName ?? c.city} ({new Date(c.eventDate).toLocaleDateString("es-ES")})
                    </li>
                  ))}
                </ul>
                <label className="mt-3 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-black">
                  <input
                    type="checkbox"
                    className="accent-black"
                    checked={forceIgnoreConflicts}
                    onChange={(e) => setForceIgnoreConflicts(e.target.checked)}
                  />
                  Forzar de todas formas
                </label>
              </div>
            )}
          </div>

          {/* Hitos */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Hitos</p>
              <button
                onClick={addMilestone}
                className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:text-[#FF3B00]"
              >
                <Plus className="h-3 w-3" />
                Añadir
              </button>
            </div>
            <div className="space-y-2">
              {milestones.map((m, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={m.title}
                    onChange={(e) => updateMilestone(i, { title: e.target.value })}
                    placeholder="Título del hito"
                    className="flex-1 px-3 py-2 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
                  />
                  <input
                    type="number"
                    value={m.offsetDays}
                    onChange={(e) => updateMilestone(i, { offsetDays: Number(e.target.value) })}
                    title="Días respecto al evento (negativo = antes)"
                    className="w-20 px-3 py-2 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
                  />
                  <button
                    onClick={() => removeMilestone(i)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center border border-black text-black transition-colors hover:bg-[#FF3B00]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <p className="border border-[#FF3B00] bg-white px-4 py-3 text-center font-mono text-xs font-bold uppercase tracking-widest text-[#FF3B00]">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 border-t-2 border-black px-6 py-5">
          <button
            onClick={onClose}
            className={`flex-1 ${EDITORIAL_BTN}`}
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className={`flex-1 ${EDITORIAL_BTN_INVERSE}`}
          >
            {saving ? "Guardando…" : "Crear hold"}
          </button>
        </div>
      </div>
    </div>
  )
}
