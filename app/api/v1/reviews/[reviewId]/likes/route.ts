import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string | null {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  if (!token) return null
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? null
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  const { reviewId } = await params
  const userId = getUserId(request)
  if (!userId) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  const review = store.addLike(reviewId, userId)
  if (!review) return NextResponse.json({ error: "Review no encontrada" }, { status: 404 })

  return NextResponse.json(review)
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  const { reviewId } = await params
  const userId = getUserId(request)
  if (!userId) return NextResponse.json({ error: "No autenticado" }, { status: 401 })

  const review = store.removeLike(reviewId, userId)
  if (!review) return NextResponse.json({ error: "Review no encontrada" }, { status: 404 })

  return NextResponse.json(review)
}
