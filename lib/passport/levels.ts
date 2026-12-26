import type { PassportLevel } from "@/lib/api/types/passport"

/** Los niveles del pasaporte, de menor a mayor. */
export const PASSPORT_LEVELS: { value: PassportLevel; label: string }[] = [
  { value: "BRONZE", label: "Bronce" },
  { value: "SILVER", label: "Plata" },
  { value: "GOLD", label: "Oro" },
  { value: "PLATINUM", label: "Platino" },
]

export const levelLabel = (level: PassportLevel) => PASSPORT_LEVELS.find((l) => l.value === level)?.label ?? level
