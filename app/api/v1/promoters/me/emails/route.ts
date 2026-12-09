import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET() {
  const emails = store.emails
    .filter((e) => e.promoterId === "mock-promoter-id")
    .sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime())
    .map(({ bodyText: _b, bodyHtml: _h, ...rest }) => rest)

  return NextResponse.json(emails)
}
