import { NextRequest, NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params
  const url = new URL(req.url)
  const page = parseInt(url.searchParams.get("page") ?? "0")
  const size = parseInt(url.searchParams.get("size") ?? "20")

  const emails = store.emails
    .filter((e) => e.promoterId === "mock-promoter-id" && e.eventId === eventId)
    .sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime())
    .map(({ bodyText: _b, bodyHtml: _h, ...rest }) => rest)

  return NextResponse.json({ content: emails.slice(page * size, (page + 1) * size), page, size, total: emails.length })
}
