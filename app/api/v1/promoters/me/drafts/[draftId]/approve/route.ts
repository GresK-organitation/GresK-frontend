import { NextRequest, NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ draftId: string }> },
) {
  const { draftId } = await params
  const draft = store.getDraftById(draftId, "mock-promoter-id")
  if (!draft) return NextResponse.json({ error: "Borrador no encontrado" }, { status: 404 })
  if (draft.status !== "PENDING_REVIEW")
    return NextResponse.json({ error: "El borrador ya fue procesado" }, { status: 409 })

  const body = await req.json().catch(() => ({}))
  const now = new Date().toISOString()

  const updated = store.updateDraft(draftId, {
    status: "SENT",
    editedBody: body.editedBody ?? draft.editedBody,
    approvedAt: now,
    sentAt: now,
  })
  return NextResponse.json(updated)
}
