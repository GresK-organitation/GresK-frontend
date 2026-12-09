import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET() {
  return NextResponse.json(store.gmailConnection)
}
