import { NextResponse } from "next/server"
import { randomUUID } from "crypto"
import { store, type JournalMediaType } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

// No hay almacenamiento de binarios en el backend mock (igual que coverImageUrl en
// app/api/v1/events/route.ts): el fichero subido se descarta y se devuelve una URL de stock.
const PLACEHOLDER_PHOTO_URL = "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=80"
const PLACEHOLDER_VIDEO_URL = "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&q=80"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = getUserId(request)

  const entry = store.getJournalEntryById(id, userId)
  if (!entry || entry.userId !== userId) {
    return NextResponse.json({ error: "Entrada no encontrada" }, { status: 404 })
  }

  const { searchParams } = new URL(request.url)
  const formData = await request.formData()
  const mediaType = (searchParams.get("mediaType") ?? formData.get("mediaType")) as JournalMediaType | null
  const file = formData.get("file")

  if (mediaType !== "PHOTO" && mediaType !== "VIDEO") {
    return NextResponse.json({ error: "mediaType debe ser PHOTO o VIDEO" }, { status: 400 })
  }
  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "Falta el fichero" }, { status: 400 })
  }

  const limit = mediaType === "PHOTO" ? 10 : 5
  if (store.countMediaByType(id, mediaType) >= limit) {
    return NextResponse.json(
      { error: `Se ha alcanzado el máximo de ${limit} ${mediaType === "PHOTO" ? "fotos" : "vídeos"} por entrada` },
      { status: 422 }
    )
  }

  // La duración real solo se conoce en el cliente en modo mock (no hay inspección de vídeo
  // server-side); confiamos en el campo durationSeconds si el cliente lo envía.
  const clientDuration = formData.get("durationSeconds")
  const durationSeconds = clientDuration ? Number(clientDuration) : null
  if (mediaType === "VIDEO" && durationSeconds !== null && durationSeconds > 15) {
    return NextResponse.json({ error: "El vídeo supera los 15 segundos permitidos" }, { status: 422 })
  }

  const displayOrder = store.getMediaForEntry(id).length
  const media = {
    mediaId: randomUUID(),
    entryId: id,
    mediaType,
    url: mediaType === "PHOTO" ? PLACEHOLDER_PHOTO_URL : PLACEHOLDER_VIDEO_URL,
    displayOrder,
    durationSeconds: mediaType === "VIDEO" ? durationSeconds ?? 15 : null,
  }
  store.addJournalMedia(media)

  return NextResponse.json(media, { status: 201 })
}
