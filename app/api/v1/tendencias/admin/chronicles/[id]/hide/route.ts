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
  const ok = store.hideChronicle(id)
  if (!ok) {
    return NextResponse.json({ error: "Crónica no encontrada" }, { status: 404 })
  }
  return new NextResponse(null, { status: 204 })
}
