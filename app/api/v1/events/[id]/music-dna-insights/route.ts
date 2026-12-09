import { NextResponse } from "next/server"
import { getMockEventMusicDnaInsights } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getPromoterId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-promoter-id"
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const promoterId = getPromoterId(request)
  const insights = getMockEventMusicDnaInsights(id, promoterId)

  if (insights === null) return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 })
  if (insights === "FORBIDDEN") {
    return NextResponse.json({ error: "Este evento no pertenece a tu cuenta de promotora" }, { status: 403 })
  }
  return NextResponse.json(insights)
}
