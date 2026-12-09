import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ emailId: string }> },
) {
  const { emailId } = await params
  const email = store.getEmailById(emailId, "mock-promoter-id")
  if (!email) return NextResponse.json({ error: "Email no encontrado" }, { status: 404 })
  return NextResponse.json(email)
}
