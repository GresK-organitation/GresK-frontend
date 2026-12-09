import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function DELETE() {
  store.setGmailConnection({ connected: false, gmailAddress: null })
  return new NextResponse(null, { status: 204 })
}
