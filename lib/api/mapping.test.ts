import { beforeEach, describe, expect, test, vi } from "vitest"
import { getCalendarAccounts, getCalendarAuthUrl } from "./agenda"
import { loginUser, registerPromoter, registerUser } from "./account"
import { createArtist, getArtistSpotifyMetrics, getEpkPublicDownloadUrl, getMyArtists } from "./artist"
import { getBookings } from "./booking"
import { getLogo, isShareable } from "./contract"
import { voteBringThem } from "./discovery"
import { getEmailNegotiation, replyToEmail } from "./email"
import { formatGenres, getEvent, purchasedTicketHref } from "./event"
import { DIMENSION_ORDER, generateMusicDnaCard, getMyMusicDna, getPublicMusicDnaCard, toRadarPoints } from "./musicdna"
import { notifyUnassignedChanged, UNASSIGNED_CHANGED_EVENT } from "./overview"
import { createEventQuote } from "./quotation"
import { isHospitalityCategory } from "./rider"
import { startSession } from "./session"
import { publicUrl } from "./sharing"
import { followUser, getFollowers } from "./social"
import type { ArtistDraftPayload } from "./types/artist"
import type { TicketPurchaseResponse } from "./types/event"
import type { UserMusicDnaResponse } from "./types/musicdna"

// Lo que cada función hace con la respuesta. Las rutas están en `routes.test.ts`.

const json = (body: unknown, status = 200) => Response.json(body, { status })
let requests: RequestInit[]

/** Responde con cada una, en orden; la última se repite. */
function reply(...responses: (() => Response)[]) {
  requests = []
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    requests.push(init)
    return (responses.length > 1 ? responses.shift()! : responses[0])()
  })
}

const formOf = (init: RequestInit) => init.body as FormData
const dataOf = async (init: RequestInit) => JSON.parse(await (formOf(init).get("data") as Blob).text())
const jwt = (payload: object) => `h.${btoa(JSON.stringify(payload))}.f`

beforeEach(() => startSession("token"))

describe("cuentas", () => {
  test("al entrar, el rol y la cuenta salen del token, y se acepta la cookie", async () => {
    const token = jwt({ sub: "cuenta-1", roles: ["ROLE_PROMOTER"] })
    reply(() => json({ token, expiresIn: 900 }))
    expect(await loginUser("a@b.es", "x")).toEqual({ token, expiresIn: 900, accountId: "cuenta-1", role: "promoter" })
    expect(requests[0].credentials).toBe("include")
  })

  test("con la contraseña mal se enseña el motivo del backend", async () => {
    reply(() => json({ detail: "Email o contraseña incorrectos.", code: "INVALID_CREDENTIALS" }, 401))
    await expect(loginUser("a@b.es", "x")).rejects.toThrow("Email o contraseña incorrectos.")
  })

  test("el registro manda los datos como JSON y la foto aparte", async () => {
    reply(() => json({}, 201))
    const photo = new File(["x"], "yo.png")
    await registerUser({ email: "a@b.es" } as Parameters<typeof registerUser>[0], photo)
    expect((formOf(requests[0]).get("data") as Blob).type).toBe("application/json")
    expect(await dataOf(requests[0])).toEqual({ email: "a@b.es", description: "", musicGenres: [] })
    expect(formOf(requests[0]).get("avatar")).toBeInstanceOf(File)

    await registerPromoter({ email: "a@b.es" } as Parameters<typeof registerPromoter>[0])
    expect(await dataOf(requests[1])).toMatchObject({ phone: null, website: null, musicalGenres: [] })
    expect(formOf(requests[1]).has("logo")).toBe(false)
  })
})

describe("artistas", () => {
  const raw = {
    id: "a", name: "Aurora", origin: "Vic, ES", genres: ["ELECTRONIC", "K_POP"], imageUrl: null, bio: null, status: "NEGOTIATING", fee: null,
    feeMin: null, feeMax: null, followers: null, tags: [], contact: "", instagramUrl: null, spotifyUrl: null, eventsPlayed: 0, avgRating: 0,
    createdAt: "", spotifyLinked: true, spotifyArtistId: null, spotifyName: null, spotifyImageUrl: "https://i.scdn.co/x",
  }
  const list = (summary?: object) => () => json({ content: [{ ...raw, summary }], page: 0, size: 100, total: 1 })

  test("se pinta con nombres de género legibles y la foto de Spotify si no tiene otra", async () => {
    reply(list())
    expect((await getMyArtists())[0]).toMatchObject({
      genres: ["Electrónica", "K_POP"], imageUrl: "https://i.scdn.co/x", status: "negotiating", bio: "", nextGig: undefined, openContracts: 0,
    })
  })

  test("el próximo bolo solo sale si tiene fecha", async () => {
    reply(list({ nextKind: "EVENT", nextRefId: "e", nextTitle: "Noche", nextCity: null, nextDate: "2027-01-01", openContracts: 2 }))
    expect((await getMyArtists())[0]).toMatchObject({ nextGig: { kind: "EVENT", refId: "e", title: "Noche", date: "2027-01-01" }, openContracts: 2 })
    reply(list({ nextKind: "EVENT", nextDate: null }))
    expect((await getMyArtists())[0].nextGig).toBeUndefined()
  })

  test("al crearlo, la dirección de Spotify sale del artista elegido y lo vacío va como null", async () => {
    reply(() => json(raw, 201))
    const draft = { name: "Aurora", status: "available", spotifyArtistId: "id1", socialSpotify: "otra", fee: "", spotifyGenres: [] }
    await createArtist({ ...draft, imageFile: new File(["x"], "a.png") } as unknown as ArtistDraftPayload)
    expect(await dataOf(requests[0])).toMatchObject({ spotifyUrl: "https://open.spotify.com/artist/id1", fee: null, spotifyGenres: null, status: "AVAILABLE" })
    expect(formOf(requests[0]).has("image")).toBe(true)
  })

  test("la descarga pública del EPK apunta al backend", () => {
    expect(getEpkPublicDownloadUrl("/api/v1/epk/public/t")).toBe("http://api.test/api/v1/epk/public/t")
  })
})

describe("lo que no existe todavía no es un error", () => {
  test("404 o 204 se devuelven como null", async () => {
    reply(() => new Response(null, { status: 404 }))
    expect(await getArtistSpotifyMetrics("a")).toBeNull()
    expect(await getPublicMusicDnaCard("t")).toBeNull()
    reply(() => new Response(null, { status: 204 }))
    expect(await getMyMusicDna()).toBeNull()
    expect(await getEmailNegotiation("e")).toBeNull()
  })

  test("una cuenta privada no enseña a quién sigue, sin dar error", async () => {
    reply(() => json({}, 403))
    expect(await getFollowers("u")).toEqual({ forbidden: true })
    reply(() => json({ content: [{ id: "x" }], total: 1 }))
    expect(await getFollowers("u")).toEqual({ forbidden: false, users: [{ id: "x" }], total: 1 })
  })
})

describe("mensajes propios según el código", () => {
  test.each([
    [() => voteBringThem("a"), 429, "Has alcanzado el límite diario de votos"],
    [() => voteBringThem("a"), 409, "Este artista ya no es elegible para Bring Them"],
    [() => createEventQuote("e", "EUR"), 409, "Ya existe una cotización para este evento"],
    [() => createEventQuote("e", "EUR"), 422, "El evento no tiene artista asignado"],
    [() => generateMusicDnaCard(), 409, "Necesitas más datos para generar tu carta de ADN musical"],
  ])("%s → %i", async (call, status, message) => {
    reply(() => json({}, status))
    await expect(call()).rejects.toThrow(message)
  })
})

describe("calendarios, correo y compras", () => {
  test("las cuentas de calendario llegan en mayúsculas y se usan en minúsculas", async () => {
    reply(() => json([{ id: "1", provider: "GOOGLE" }]))
    expect(await getCalendarAccounts()).toEqual([{ id: "1", provider: "google" }])
    reply(() => json({ authorizationUrl: "https://accounts" }))
    expect(await getCalendarAuthUrl("google")).toBe("https://accounts")
  })

  test("responder con adjuntos manda un formulario", async () => {
    reply(() => json({}))
    await replyToEmail("e", { body: "Hola" }, [new File(["x"], "rider.pdf")])
    expect(await dataOf(requests[0])).toEqual({ body: "Hola" })
    expect((formOf(requests[0]).getAll("files") as File[]).map((f) => f.name)).toEqual(["rider.pdf"])
  })

  test("sin fechas, las reservas van de hace un año a dentro de dos", async () => {
    vi.stubGlobal("fetch", async (url: string) => {
      const query = new URL(url).searchParams
      const days = (key: string) => Math.round((Date.parse(query.get(key)!) - Date.now()) / 86_400_000)
      expect([days("from"), days("to")]).toEqual([-365, 730])
      return json({ content: [], page: 0, size: 100, total: 0 })
    })
    await getBookings()
    expect.assertions(1)
  })

  test("el sitio de un evento antiguo sale del nombre de la sala", async () => {
    reply(() => json({ id: "e", venue: "Sala Apolo" }))
    expect((await getEvent("e")).place).toBe("Sala Apolo")
    reply(() => json({ id: "e", venue: "Sala Apolo", place: "Apolo 2" }))
    expect((await getEvent("e")).place).toBe("Apolo 2")
  })

  test("tras comprar se va a la entrada, y se dice si el pago era simulado", () => {
    const ticket = { id: "t", eventId: "e", paymentMode: "SIMULATED" } as TicketPurchaseResponse
    expect(purchasedTicketHref(ticket)).toBe("/my-tickets/t?eventId=e&pago=simulado")
    expect(purchasedTicketHref({ ...ticket, paymentMode: "LIVE" } as unknown as TicketPurchaseResponse)).toBe("/my-tickets/t?eventId=e")
  })

  test("seguir a alguien dice si queda pendiente", async () => {
    reply(() => json({ status: "PENDING" }))
    expect(await followUser("u")).toBe("PENDING")
    reply(() => json({ dataUrl: "data:image/png;base64,x" }))
    expect(await getLogo("l")).toBe("data:image/png;base64,x")
  })
})

test("géneros resumidos", () => {
  expect(formatGenres(null)).toBe("")
  expect(formatGenres(["Rock", "Pop"])).toBe("Rock · Pop")
  expect(formatGenres(["Rock", "Pop", "Jazz", "Trap"])).toBe("Rock · Pop +2")
})

test("qué se puede compartir y con qué enlace", () => {
  expect(["DRAFT", "SENT", "SIGNED", "CANCELLED", "VOIDED"].filter((s) => isShareable(s as never))).toEqual(["SENT", "SIGNED"])
  expect(publicUrl("contract", "id", "t")).toBe(`${location.origin}/contracts/public/t`)
  expect(publicUrl("rider", "id", "t")).toBe(`${location.origin}/riders/public/t?riderId=id`)
  expect([isHospitalityCategory("CATERING"), isHospitalityCategory("SOUND_PA")]).toEqual([true, false])
})

test("el radar del ADN musical conserva el orden de las dimensiones", () => {
  const dna = Object.fromEntries(DIMENSION_ORDER.map(({ key }, i) => [key, { score: i }])) as unknown as UserMusicDnaResponse
  expect(toRadarPoints(dna).map((p) => p.score)).toEqual([0, 1, 2, 3, 4, 5])
})

test("avisa a la bandeja de lo que falta por asignar", () => {
  const heard = vi.fn()
  window.addEventListener(UNASSIGNED_CHANGED_EVENT, heard, { once: true })
  notifyUnassignedChanged()
  expect(heard).toHaveBeenCalledOnce()
})
