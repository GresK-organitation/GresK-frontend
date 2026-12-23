import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET() {
  return NextResponse.json({ content: store.artists, page: 0, size: 100, total: store.artists.length })
}
