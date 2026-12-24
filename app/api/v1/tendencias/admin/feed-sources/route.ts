import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function isAdmin(request: Request): boolean {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  const roles = (payload?.roles as string[]) ?? []
  return roles.includes("ROLE_ADMIN")
}

export async function GET(request: Request) {
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Requiere rol ADMIN" }, { status: 403 })
  }
  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get("page") ?? "0")
  const size = parseInt(searchParams.get("size") ?? "20")
  const content = store.feedSources.slice(page * size, (page + 1) * size)
  return NextResponse.json({ content, page, size, total: store.feedSources.length })
}

export async function POST(request: Request) {
  if (!isAdmin(request)) {
    return NextResponse.json({ error: "Requiere rol ADMIN" }, { status: 403 })
  }
  const body = await request.json().catch(() => ({})) as {
    name?: string
    feedUrl?: string
    sourceUrl?: string
  }
  if (!body.name || !body.feedUrl) {
    return NextResponse.json({ error: "name y feedUrl son obligatorios" }, { status: 400 })
  }

  const { source, error } = store.createFeedSource({
    name: body.name,
    feedUrl: body.feedUrl,
    sourceUrl: body.sourceUrl,
  })
  if (error === "DUPLICATE") {
    return NextResponse.json({ error: "Ya existe un medio con ese feedUrl" }, { status: 409 })
  }
  return NextResponse.json(source, { status: 201 })
}
