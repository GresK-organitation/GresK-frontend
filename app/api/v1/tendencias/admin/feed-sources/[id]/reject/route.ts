import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function isAdmin(request: Request): boolean {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  const roles = (payload?.roles as string[]) ?? []
  return roles.includes("ROLE_ADMIN")
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Requiere rol ADMIN" }, { status: 403 })
  }
  const { id } = await params
  const { source, error } = store.reviewFeedSource(id, "REJECTED")
  if (error === "NOT_FOUND") {
    return NextResponse.json({ error: "Medio no encontrado" }, { status: 404 })
  }
  if (error === "INVALID_TRANSITION") {
    return NextResponse.json({ error: "El medio ya ha sido revisado" }, { status: 409 })
  }
  return NextResponse.json(source)
}
