import type { PromoterArtist } from "@/lib/api/types/artist"

const STATUS_LABEL: Record<PromoterArtist["status"], string> = {
  confirmed: "Confirmado",
  negotiating: "Negociando",
  available: "Disponible",
  inactive: "Inactivo",
}

// Separador ";" y BOM: es lo que Excel en español abre bien con acentos.
const SEP = ";"

function cell(value: string | number | undefined): string {
  let text = String(value ?? "")
  // Evita que Excel interprete el contenido como fórmula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function buildArtistsCsv(artists: PromoterArtist[]): string {
  const header = [
    "Nombre",
    "Estado",
    "Origen",
    "Géneros",
    "Caché",
    "Caché mín (€)",
    "Caché máx (€)",
    "Próximo bolo",
    "Seguidores",
    "Eventos contigo",
    "Nota media",
    "Contacto",
    "Instagram",
    "Spotify",
    "Etiquetas",
  ]
  const rows = artists.map((a) => [
    a.name,
    STATUS_LABEL[a.status],
    a.origin,
    a.genres.join(", "),
    a.fee,
    a.feeMin ?? "",
    a.feeMax ?? "",
    a.nextGig ? `${a.nextGig.date.slice(0, 10)} · ${a.nextGig.title}${a.nextGig.city ? ` (${a.nextGig.city})` : ""}` : "",
    a.followers,
    a.eventsPlayed,
    a.eventsPlayed > 0 ? a.avgRating.toFixed(1) : "",
    a.contact,
    a.socialInstagram,
    a.socialSpotify,
    a.tags.join(", "),
  ])
  return [header, ...rows].map((r) => r.map(cell).join(SEP)).join("\r\n")
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
