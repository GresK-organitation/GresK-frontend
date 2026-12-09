import { NextResponse } from "next/server"
import { randomUUID } from "crypto"
import { store, type MockCuratedList, type ListVisibility } from "@/lib/mock-server-store"
import { decodeJwtPayload } from "@/lib/api/client"

function getUserId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

interface CreateListBody {
  title: string
  description?: string | null
  visibility?: ListVisibility
}

export async function POST(request: Request) {
  const userId = getUserId(request)
  const body = (await request.json()) as CreateListBody

  if (!body.title || !body.title.trim()) {
    return NextResponse.json({ error: "title es obligatorio" }, { status: 400 })
  }

  const now = new Date().toISOString()
  const list: MockCuratedList = {
    listId: randomUUID(),
    ownerId: userId,
    title: body.title,
    description: body.description ?? null,
    visibility: body.visibility ?? "PRIVATE",
    createdAt: now,
    updatedAt: now,
  }
  store.addCuratedList(list)
  return NextResponse.json({ ...list, items: [] }, { status: 201 })
}
