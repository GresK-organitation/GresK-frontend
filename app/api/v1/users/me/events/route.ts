import { NextResponse } from "next/server"
import { decodeJwtPayload } from "@/lib/api/client"
import { store } from "@/lib/mock-server-store"

function getUserId(request: Request): string {
  const auth = request.headers.get("Authorization") ?? ""
  const token = auth.replace("Bearer ", "").trim()
  const payload = decodeJwtPayload(token)
  return (payload?.sub as string) ?? "mock-user-id"
}

export async function GET(request: Request) {
  const userId = getUserId(request)
  const events = store.events

  const eventSeed1 = events.find((e) => e.id === "event-seed-1")
  const eventSeed2 = events.find((e) => e.id === "event-seed-2")

  // Para mock-user-id (Javier C.): asistió a event-seed-1 con review, event-seed-2 pendiente
  // Para mock-user-2-id (Ana R.): asistió a event-seed-2 con review, event-seed-1 pendiente
  const isUser2 = userId === "mock-user-2-id"

  const communityAvg1 = (5 + 4 + 4 + 5 + 3) / 5   // reviews seed 1-5
  const communityAvg2 = 5                             // review seed 6

  const result = []

  if (eventSeed1) {
    result.push({
      ticketId:          isUser2 ? "ticket-u2-event1" : "ticket-u1-event1",
      eventId:           eventSeed1.id,
      title:             eventSeed1.title,
      venue:             eventSeed1.venue ?? eventSeed1.city ?? "",
      coverImageUrl:     eventSeed1.coverImageUrl,
      genre:             eventSeed1.genres[0] ?? null,
      date:              eventSeed1.eventDate.slice(0, 10),
      pending:           isUser2,
      reviewId:          isUser2 ? null : "review-seed-3",
      overallRating:     isUser2 ? 0 : 4,
      artistRating:      isUser2 ? 0 : 5,
      soundRating:       isUser2 ? 0 : 4,
      ambienceRating:    isUser2 ? 0 : 3,
      venueRating:       isUser2 ? 0 : 4,
      setlistRating:     isUser2 ? 0 : 5,
      comment:           isUser2 ? null : "El aforo estaba bastante lleno y costaba moverse, pero el show compensó con creces.",
      photoUrl:          null,
      pointsAwarded:     isUser2 ? 0 : 100,
      communityAvgRating: communityAvg1,
    })
  }

  if (eventSeed2) {
    result.push({
      ticketId:          isUser2 ? "ticket-u2-event2" : "ticket-u1-event2",
      eventId:           eventSeed2.id,
      title:             eventSeed2.title,
      venue:             eventSeed2.venue ?? eventSeed2.city ?? "",
      coverImageUrl:     eventSeed2.coverImageUrl,
      genre:             eventSeed2.genres[0] ?? null,
      date:              eventSeed2.eventDate.slice(0, 10),
      pending:           !isUser2,
      reviewId:          isUser2 ? "review-seed-6" : null,
      overallRating:     isUser2 ? 5 : 0,
      artistRating:      isUser2 ? 5 : 0,
      soundRating:       isUser2 ? 5 : 0,
      ambienceRating:    isUser2 ? 5 : 0,
      venueRating:       isUser2 ? 5 : 0,
      setlistRating:     isUser2 ? 5 : 0,
      comment:           isUser2 ? "C. Tangana es otro nivel. El Wizink entero cantando cada canción. Histórico." : null,
      photoUrl:          null,
      pointsAwarded:     isUser2 ? 150 : 0,
      communityAvgRating: communityAvg2,
    })
  }

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get("page") ?? "0")
  const size = parseInt(searchParams.get("size") ?? "20")
  return NextResponse.json({ content: result.slice(page * size, (page + 1) * size), page, size, total: result.length })
}
