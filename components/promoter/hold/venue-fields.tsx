import type { VenueResponse } from "@/lib/api/types/venue"

/** Valor del desplegable para un recinto que no está en el catálogo. */
export const CUSTOM_VENUE_VALUE = "__custom__"

export interface CustomVenue {
  name: string
  country: string
  city: string
}

/** Recinto de la reserva: del catálogo o escrito a mano. */
export function VenueFields({ venues, loaded, selectedId, onSelect, custom, onCustom, region, onRegion }: {
  venues: VenueResponse[]
  loaded: boolean
  selectedId: string
  onSelect: (id: string) => void
  custom: CustomVenue
  onCustom: (change: Partial<CustomVenue>) => void
  region: string
  onRegion: (region: string) => void
}) {
  return (
    <div>
      <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">Recinto *</span>
      <select
        aria-label="Recinto"
        value={selectedId}
        onChange={(e) => onSelect(e.target.value)}
        className="mt-1.5 w-full px-4 py-3 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
      >
        <option value="">
          {loaded ? "Selecciona un recinto..." : "Cargando recintos..."}
        </option>
        {venues.map((v) => (
          <option key={v.id} value={v.id}>{v.name} — {v.address.city}</option>
        ))}
        <option value={CUSTOM_VENUE_VALUE}>Recinto no catalogado…</option>
      </select>
      <p className="mt-1.5 font-mono text-[11px] text-black/65">
        Al elegir un recinto del catálogo, la opción queda enlazada a su ficha
        (aforos, hora límite, licencias) y aparecerá en su listado de reservas.
      </p>

      {selectedId === CUSTOM_VENUE_VALUE && (
        <div className="mt-2 space-y-2">
          <input
            aria-label="Nombre del recinto"
            type="text"
            value={custom.name}
            onChange={(e) => onCustom({ name: e.target.value })}
            placeholder="Nombre del recinto"
            className="w-full px-4 py-3 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              aria-label="País"
              type="text"
              value={custom.country}
              onChange={(e) => onCustom({ country: e.target.value })}
              placeholder="País"
              className="w-full px-4 py-2.5 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
            />
            <input
              aria-label="Ciudad"
              type="text"
              value={custom.city}
              onChange={(e) => onCustom({ city: e.target.value })}
              placeholder="Ciudad"
              className="w-full px-4 py-2.5 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
            />
          </div>
        </div>
      )}

      <input
        aria-label="Región o provincia"
        type="text"
        value={region}
        onChange={(e) => onRegion(e.target.value)}
        placeholder="Región / provincia (opcional, para exclusividad)"
        className="mt-2 w-full px-4 py-2.5 border border-black bg-white font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
      />
    </div>
  )
}
