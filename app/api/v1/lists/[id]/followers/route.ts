import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get("page") ?? "0")
  const size = parseInt(searchParams.get("size") ?? "20")

  const { content, totalElements, totalPages } = store.getFollowers(id, page, size)
  return NextResponse.json({ content, totalElements, page, size, totalPages })
}
