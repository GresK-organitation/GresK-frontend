import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET() {
  const drafts = store.drafts
    .filter((d) => d.promoterId === "mock-promoter-id" && d.status === "PENDING_REVIEW")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  return NextResponse.json({ content: drafts, page: 0, size: 100, total: drafts.length })
}
