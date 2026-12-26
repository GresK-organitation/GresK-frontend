import type { RiderResponse, StageElementData, StaffMemberData, UpdateRiderPayload } from "@/lib/api/types/rider"

/** Datos generales del rider, tal como están en pantalla: se guardan solos. */
export interface RiderDraft {
  name: string
  soundCheckMinutes: string
  soundCheckNotes: string
  width: string
  depth: string
  height: string
  outlets: string
  drumRiser: boolean
  stageElements: StageElementData[]
  staff: StaffMemberData[]
  technicalNotes: string
  hospitalityNotes: string
}

export function toDraft(r: RiderResponse): RiderDraft {
  const d = r.stageDimensions
  return {
    name: r.name,
    soundCheckMinutes: r.soundCheckDurationMinutes?.toString() ?? "",
    soundCheckNotes: r.soundCheckNotes ?? "",
    width: d?.widthMeters?.toString() ?? "",
    depth: d?.depthMeters?.toString() ?? "",
    height: d?.minHeightMeters?.toString() ?? "",
    outlets: d?.powerOutlets?.toString() ?? "",
    drumRiser: d?.hasDrumRiser ?? false,
    stageElements: r.stageElements ?? [],
    staff: r.staff ?? [],
    technicalNotes: r.additionalNotes ?? "",
    hospitalityNotes: r.hospitalityNotes ?? "",
  }
}

/** Número escrito, o `null` si no lo es. */
export const num = (s: string) => (Number.isFinite(parseFloat(s)) ? parseFloat(s) : null)

export function toPayload(d: RiderDraft): UpdateRiderPayload {
  return {
    name: d.name.trim() || null,
    soundCheckDurationMinutes: num(d.soundCheckMinutes),
    soundCheckNotes: d.soundCheckNotes,
    stageDimensions: {
      widthMeters: num(d.width),
      depthMeters: num(d.depth),
      minHeightMeters: num(d.height),
      powerOutlets: num(d.outlets),
      hasDrumRiser: d.drumRiser,
    },
    stageElements: d.stageElements,
    // Una fila a medio escribir se queda en pantalla y se guarda cuando tenga rol y nombre.
    staff: d.staff.filter((s) => s.role.trim() && s.name.trim()),
    additionalNotes: d.technicalNotes,
    hospitalityNotes: d.hospitalityNotes,
  }
}
