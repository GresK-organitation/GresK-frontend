import { NextRequest, NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ emailId: string }> },
) {
  const { emailId } = await params
  const { eventId } = await req.json()
  if (!eventId) return NextResponse.json({ error: "eventId requerido" }, { status: 400 })

  const updated = store.linkEmail(emailId, eventId)
  if (!updated) return NextResponse.json({ error: "Email no encontrado" }, { status: 404 })
  return NextResponse.json(updated)
}
