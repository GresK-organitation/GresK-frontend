"use client"

import { BOOKING_STATUS_LABEL } from "@/lib/promoter/booking-status"
import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { createHold, checkExclusivity } from "@/lib/api/booking"
import type { HoldLevel, MilestoneBlueprint, ExclusivityConflict } from "@/lib/api/types/booking"
import { getMyArtists } from "@/lib/api/artist"
import type { PromoterArtist } from "@/lib/api/types/artist"
import { getVenues } from "@/lib/api/venue"
import type { VenueResponse } from "@/lib/api/types/venue"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, editorialTabClass } from "@/components/ui/editorial"
import { ApiError } from "@/lib/api/client"
import { loadFailed } from "@/lib/toast"
import { ExclusivityFields, type Exclusivity } from "@/components/promoter/hold/exclusivity-fields"
import { MilestoneFields } from "@/components/promoter/hold/milestone-fields"
import { VenueFields, type CustomVenue } from "@/components/promoter/hold/venue-fields"
import { endOfDay, toInstant } from "@/lib/utils/date-input"

interface Props {
  onClose: () => void
  onCreated: () => void
  /** Preselecciona el recinto cuando el modal se abre desde la ficha de un recinto. */
  initialVenueId?: string
}

const HOLD_LEVELS: HoldLevel[] = ["HOLD_1", "HOLD_2"]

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
  const [custom, setCustom] = useState<CustomVenue>({ name: "", country: "", city: "" })
  const [region, setRegion] = useState("")

  const [eventDate, setEventDate] = useState("")
  const [holdLevel, setHoldLevel] = useState<HoldLevel>("HOLD_1")
  const [holdExpiresAt, setHoldExpiresAt] = useState("")

  const [milestones, setMilestones] = useState<MilestoneBlueprint[]>(DEFAULT_MILESTONES)

  const [exclusivity, setExclusivity] = useState<Exclusivity>({ daysBefore: 15, daysAfter: 15, radiusKm: "" })
  const { daysBefore, daysAfter, radiusKm } = exclusivity

  const [conflicts, setConflicts] = useState<ExclusivityConflict[]>([])
  const [checkingConflicts, setCheckingConflicts] = useState(false)
  const [forceIgnoreConflicts, setForceIgnoreConflicts] = useState(false)

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getMyArtists().then(setArtists).catch(loadFailed("los artistas"))
    getVenues().then(setVenues).catch(loadFailed("las salas")).finally(() => setVenuesLoaded(true))
  }, [])

  const catalogVenue = venues.find((v) => v.id === selectedVenueId) ?? null

  const venueId = catalogVenue ? catalogVenue.id : null
  const venueName = catalogVenue ? catalogVenue.name : custom.name
  const country = catalogVenue ? catalogVenue.address.country : custom.country
  const city = catalogVenue ? catalogVenue.address.city : custom.city

  // Preview de conflictos de exclusividad al cambiar artista/venue/fecha.
  useEffect(() => {
    if (!artistId || !venueName.trim() || !country.trim() || !city.trim() || !eventDate) {
      setConflicts([])
      return
    }
    const timer = setTimeout(async () => {
      setCheckingConflicts(true)
      try {
        setConflicts(await checkExclusivity({
          artistId,
          venue: {
            venueId,
            venueName: venueName.trim(),
            country: country.trim(),
            region: region.trim() || null,
            city: city.trim(),
            radiusKm: radiusKm ? Number(radiusKm) : null,
          },
          eventDate: toInstant(eventDate),
          daysBefore,
          daysAfter,
        }))
      } catch {
        // no bloquear el formulario si el preview falla
      } finally {
        setCheckingConflicts(false)
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [artistId, venueId, venueName, country, region, city, eventDate, radiusKm, daysBefore, daysAfter])

  function validate(): string | null {
    if (!artistId) return "Selecciona un artista"
    if (!selectedVenueId) return "Selecciona un recinto"
    if (!venueName.trim() || !country.trim() || !city.trim()) return "Completa los datos del recinto"
    if (!eventDate) return "La fecha del evento es obligatoria"
    if (!holdExpiresAt) return "Indica cuándo caduca la opción"
    if (new Date(endOfDay(holdExpiresAt)) <= new Date()) return "La fecha de expiración debe ser futura"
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
        eventDate: toInstant(eventDate),
        holdLevel,
        holdExpiresAt: endOfDay(holdExpiresAt),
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
      if (e instanceof ApiError && e.status === 409) {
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
          <label className="block">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Artista *</span>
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
          </label>

          <VenueFields
            venues={venues}
            loaded={venuesLoaded}
            selectedId={selectedVenueId}
            onSelect={setSelectedVenueId}
            custom={custom}
            onCustom={(change) => setCustom((prev) => ({ ...prev, ...change }))}
            region={region}
            onRegion={setRegion}
          />

          {/* Fecha del evento + nivel de hold */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Fecha del evento *</span>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="mt-1.5 w-full px-4 py-3 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
              />
            </label>
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Nivel</span>
              <div className="mt-1.5 flex gap-2">
                {HOLD_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setHoldLevel(lvl)}
                    className={`flex-1 ${editorialTabClass(holdLevel === lvl)}`}
                  >
                    {BOOKING_STATUS_LABEL[lvl]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Expiración del hold */}
          <label className="block">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              La opción caduca el *
            </span>
            <input
              type="date"
              value={holdExpiresAt}
              onChange={(e) => setHoldExpiresAt(e.target.value)}
              className="mt-1.5 w-full px-4 py-3 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
            />
          </label>

          <ExclusivityFields
            value={exclusivity}
            onChange={(change) => setExclusivity((prev) => ({ ...prev, ...change }))}
            checking={checkingConflicts}
            conflicts={conflicts}
            force={forceIgnoreConflicts}
            onForce={setForceIgnoreConflicts}
          />

          <MilestoneFields milestones={milestones} onChange={setMilestones} />

          {error && (
            <p className="border border-[#FF3B00] bg-white px-4 py-3 text-center font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">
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
            {saving ? "Guardando…" : "Crear opción"}
          </button>
        </div>
      </div>
    </div>
  )
}
