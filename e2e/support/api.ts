import { randomUUID } from "node:crypto"
import { expect, type APIRequestContext, type Page } from "@playwright/test"
import { API_URL } from "./env"

export interface Credentials { email: string; password: string }

const ADMIN = { email: "admin@e2e.test", password: "Admin-de-los-e2e-1" } // e2e/docker-compose.yml
const PASSWORD = "Noches-de-sala-1"

export const newFan = (): Credentials => ({ email: `fan-${randomUUID()}@e2e.test`, password: PASSWORD })
/** La deja lista `setup.ts` para todas las pruebas. */
export const PROMOTER: Credentials = { email: "promotora@e2e.test", password: PASSWORD }

const url = (path: string) => `${API_URL}/api/v1${path}`
const part = (data: object) => ({ data: { name: "data.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(data)) } })

async function token(request: APIRequestContext, who: Credentials) {
  const res = await request.post(url("/auth/login"), { data: who })
  expect(res.ok(), `entrar como ${who.email}: ${res.status()}`).toBe(true)
  return (await res.json()).token as string
}

export async function registerFan(request: APIRequestContext, fan: Credentials) {
  const res = await request.post(url("/auth/register/user"), {
    multipart: part({ ...fan, name: "Fan de prueba", city: "Barcelona", description: "", musicGenres: ["INDIE"] }),
  })
  expect(res.ok(), await res.text()).toBe(true)
}

/** Crea la promotora la primera vez y la aprueba como administración. */
export async function ensurePromoter(request: APIRequestContext) {
  const res = await request.post(url("/auth/register/promoter"), {
    multipart: part({
      ...PROMOTER, name: "Promotora de prueba", street: "Carrer de prova 1", city: "Barcelona", country: "España",
      description: "", musicalGenres: ["INDIE"], phone: "+34 600 000 000", website: "https://example.com",
    }),
  })
  if (res.status() === 409) return
  expect(res.ok(), await res.text()).toBe(true)
  const headers = { Authorization: `Bearer ${await token(request, ADMIN)}` }
  const { content } = await (await request.get(url("/admin/promoters?size=100"), { headers })).json()
  const { id } = content.find((p: { email: string }) => p.email === PROMOTER.email)
  const approved = await request.patch(url(`/admin/account/${id}/approve`), { headers })
  expect(approved.ok(), await approved.text()).toBe(true)
}

/** Una sala nueva no admite confirmar conciertos hasta que administración la verifica. Con otro `request`: la cookie de la página es de la promotora. */
export async function verifyVenue(request: APIRequestContext, name: string) {
  const headers = { Authorization: `Bearer ${await token(request, ADMIN)}` }
  const { content } = await (await request.get(url("/venues?size=100"), { headers })).json()
  const { id } = content.find((v: { name: string }) => v.name === name)
  const verified = await request.post(url(`/venues/${id}/verify`), { headers })
  expect(verified.ok(), await verified.text()).toBe(true)
}

/** Artista de la promotora, para el contrato y el rider. Devuelve su nombre. */
export async function createArtist(request: APIRequestContext, session: string): Promise<string> {
  const name = `Artista ${randomUUID().slice(0, 8)}`
  const res = await request.post(url("/artists"), {
    headers: { Authorization: `Bearer ${session}` },
    multipart: part({ name, origin: "Barcelona, España", genres: ["INDIE"], bio: "Artista de prueba.", status: "CONFIRMED", contact: `${randomUUID()}@e2e.test` }),
  })
  expect(res.ok(), await res.text()).toBe(true)
  return name
}

/** Una fecha reservada para ese artista y un músico en su banda: de ahí salen las fechas y el grupo de una gira. */
export async function prepareTour(request: APIRequestContext, session: string, artist: string, date: string) {
  const headers = { Authorization: `Bearer ${session}` }
  const { content } = await (await request.get(url("/artists/me?size=100"), { headers })).json()
  const { id: artistId } = content.find((a: { name: string }) => a.name === artist)
  const band = await request.post(url(`/artists/${artistId}/band-members`), { headers, data: { name: "Músico de prueba", roleInBand: "Voz" } })
  expect(band.ok(), await band.text()).toBe(true)
  const hold = await request.post(url("/bookings/holds"), {
    headers,
    data: {
      artistId, eventDate: `${date}T12:00:00Z`, holdLevel: "HOLD_1", holdExpiresAt: new Date(Date.now() + 7 * 24 * 3600_000).toISOString(),
      venue: { venueId: null, venueName: "Sala de la gira", country: "España", region: null, city: "València", radiusKm: null },
      milestoneBlueprints: [], exclusivity: { country: "España", region: null, city: "València", radiusKm: null, daysBefore: 0, daysAfter: 0 },
    },
  })
  expect(hold.ok(), await hold.text()).toBe(true)
}

/** Entra sin pasar por el formulario: deja la cookie de sesión en el navegador de la prueba y devuelve el token. */
export function signIn(page: Page, who: Credentials) {
  return token(page.request, who)
}
