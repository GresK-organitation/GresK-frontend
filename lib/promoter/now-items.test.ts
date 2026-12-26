import { expect, test } from "vitest"
import { buildNowItems, type NowData } from "./now-items"

const NOTHING: NowData = {
  now: Date.parse("2027-01-10T12:00:00Z"), todayStr: "2027-01-10",
  agendaItems: [], emails: [], drafts: [], shows: [], events: [], pendingRiders: [], installments: [], docAlerts: [], milestones: null,
}
const actions = { onCompleteTask: () => {}, onOpenChecklist: () => {}, reloadEmails: () => {} }

test("un hito de votos avisa sin ser urgente, y el siguiente es otro aviso aunque se pospusiera el anterior", () => {
  const milestone = { artistId: "a", artistName: "Mourn", citySlug: "girona", cityDisplayName: "Girona", votes: 25, reachedAt: "2027-01-08T10:00:00Z" }
  const [first] = buildNowItems({ ...NOTHING, milestones: [milestone] }, actions)
  expect(first).toMatchObject({ urgency: 2, title: "25 personas piden a Mourn en Girona", href: "/promoter/bring-them" })
  const [next] = buildNowItems({ ...NOTHING, milestones: [{ ...milestone, votes: 50 }] }, actions)
  expect(next.id).not.toBe(first.id)
})

test("mientras carga no hay nada que atender", () => {
  expect(buildNowItems(NOTHING, actions)).toEqual([])
})
