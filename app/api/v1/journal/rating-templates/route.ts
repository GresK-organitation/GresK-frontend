import { NextResponse } from "next/server"

const RATING_TEMPLATES: Record<string, string[]> = {
  JAZZ: ["Improvisación", "Sonido", "Interacción con el público", "Ambiente"],
  ROCK: ["Energía", "Sonido", "Repertorio", "Ambiente"],
  POP: ["Puesta en escena", "Voz", "Repertorio", "Ambiente"],
  TECHNO: ["Selección musical", "Sonido", "Iluminación", "Ambiente"],
  HOUSE: ["Selección musical", "Sonido", "Iluminación", "Ambiente"],
  ELECTRONIC: ["Selección musical", "Sonido", "Visuales", "Ambiente"],
  REGGAETON: ["Energía", "Repertorio", "Ambiente", "Público"],
  HIP_HOP: ["Flow", "Repertorio", "Sonido", "Ambiente"],
  INDIE: ["Sonido", "Repertorio", "Ambiente", "Cercanía"],
  METAL: ["Energía", "Sonido", "Repertorio", "Ambiente"],
  TRAP: ["Energía", "Repertorio", "Ambiente", "Público"],
  CLASSICAL: ["Interpretación", "Acústica", "Programa", "Ambiente"],
  FLAMENCO: ["Duende", "Técnica", "Puesta en escena", "Ambiente"],
  R_AND_B: ["Voz", "Sonido", "Repertorio", "Ambiente"],
  PUNK: ["Energía", "Actitud", "Sonido", "Ambiente"],
  LATIN_JAZZ: ["Improvisación", "Ritmo", "Sonido", "Ambiente"],
  SURPRISE: ["Sorpresa", "Energía", "Ambiente", "Recuerdo"],
}

const DEFAULT_SUGGESTIONS = ["Sonido", "Ambiente", "Repertorio", "Puesta en escena"]

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const genre = searchParams.get("genre")
  const suggestions = genre ? RATING_TEMPLATES[genre] ?? DEFAULT_SUGGESTIONS : DEFAULT_SUGGESTIONS
  return NextResponse.json({ suggestions })
}
