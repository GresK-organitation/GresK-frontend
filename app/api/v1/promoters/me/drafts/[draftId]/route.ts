import { NextRequest, NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ draftId: string }> },
) {
  const { draftId } = await params
  const draft = store.getDraftById(draftId, "mock-promoter-id")
  if (!draft) return NextResponse.json({ error: "Borrador no encontrado" }, { status: 404 })

  const originalEmail = store.getEmailById(draft.emailId, "mock-promoter-id")
  return NextResponse.json({ draft, originalEmail })
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ draftId: string }> },
) {
  const { draftId } = await params
  const draft = store.getDraftById(draftId, "mock-promoter-id")
  if (!draft) return NextResponse.json({ error: "Borrador no encontrado" }, { status: 404 })
  if (draft.status !== "PENDING_REVIEW")
    return NextResponse.json({ error: "El borrador no está pendiente de revisión" }, { status: 409 })

  const { body } = await req.json()
  const updated = store.updateDraft(draftId, { editedBody: body })
  return NextResponse.json(updated)
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ draftId: string }> },
) {
  const { draftId } = await params
  const draft = store.getDraftById(draftId, "mock-promoter-id")
  if (!draft) return NextResponse.json({ error: "Borrador no encontrado" }, { status: 404 })

  store.updateDraft(draftId, { status: "DISCARDED" })
  return new NextResponse(null, { status: 204 })
}
