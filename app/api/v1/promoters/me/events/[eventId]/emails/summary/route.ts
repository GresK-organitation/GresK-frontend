import { NextResponse } from "next/server"
import { store } from "@/lib/mock-server-store"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params
  const event = store.events.find((e) => e.id === eventId)

  const emails = store.emails.filter(
    (e) => e.promoterId === "mock-promoter-id" && e.eventId === eventId,
  )

  const classificationCounts: Record<string, number> = {}
  for (const e of emails) {
    classificationCounts[e.classification] = (classificationCounts[e.classification] ?? 0) + 1
  }

  const lastEmail = emails.sort(
    (a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime(),
  )[0]

  const pendingDrafts = store.drafts.filter(
    (d) =>
      d.promoterId === "mock-promoter-id" &&
      d.status === "PENDING_REVIEW" &&
      emails.some((e) => e.id === d.emailId),
  ).length

  const riderVersions = store.riderVersions.filter(
    (v) => v.eventId === eventId && v.promoterId === "mock-promoter-id",
  )
  const latestRider = riderVersions.sort((a, b) => b.versionNumber - a.versionNumber)[0]

  const summary = {
    eventId,
    eventName: event?.title ?? eventId,
    emailCount: emails.length,
    lastEmailAt: lastEmail?.receivedAt ?? null,
    pendingActions: pendingDrafts,
    classificationCounts,
    keyEntities:
      latestRider
        ? Object.fromEntries(
            Object.entries(latestRider.riderData).map(([k, v]) => [k, String(v)]),
          )
        : {},
    riderVersion: latestRider?.versionNumber ?? null,
    riderLastUpdated: latestRider?.createdAt ?? null,
    riderPendingItems: [] as string[],
    pendingDrafts,
  }

  return NextResponse.json(summary)
}
