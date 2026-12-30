import { NextResponse } from "next/server"
import { appendFile, mkdir } from "fs/promises"
import path from "path"
import { appendToSheet } from "@/lib/api/landing"
import { rateLimiter } from "@/lib/utils/rate-limit"

// Respuestas de las encuestas de la landing, la del público y la de promotoras (docs/LANDING_SURVEY_SHEETS.md).
// - Se guardan, una por línea, en data/landing-survey.jsonl (fuera de git).
// - Con LANDING_SURVEY_WEBHOOK_URL se envían además a la hoja de cálculo. En producción es obligatoria:
//   el disco del servidor se borra en cada despliegue y las respuestas se perderían.

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 10).map((x) => x.slice(0, 80)) : [])

const promoterAnswers = (body: Record<string, unknown>) => ({
  shows: str(body.shows, 40) || null,
  tools: list(body.tools),
  pain: str(body.pain, 2000),
  features: list(body.features).slice(0, 3),
  price: str(body.price, 40) || null,
  wantsFeature: str(body.wantsFeature, 40) || null,
  featureIdea: str(body.featureIdea, 2000),
  pilot: str(body.pilot, 40) || null,
})

const fanAnswers = (body: Record<string, unknown>) => ({
  concerts: str(body.concerts, 40) || null,
  discovery: list(body.discovery),
  features: list(body.features).slice(0, 3),
  unused: list(body.unused),
  wouldUse: str(body.wouldUse, 40) || null,
  missing: str(body.missing, 2000),
})

const fail = (status: number, error: string) => NextResponse.json({ error }, { status })

/** Cada persona la envía una vez; el margen es para quienes comparten conexión. */
const allow = rateLimiter(5, 10 * 60_000)

/** El último valor lo escribe el proxy de delante (o Next, sin proxy); los anteriores los puede inventar el cliente. */
const clientIp = (request: Request) => request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "desconocida"

export async function POST(request: Request) {
  const webhook = process.env.LANDING_SURVEY_WEBHOOK_URL
  if (!webhook && process.env.NODE_ENV === "production") {
    console.error("[landing-survey] falta LANDING_SURVEY_WEBHOOK_URL: se rechazan las respuestas para no perderlas")
    return fail(503, "Ahora mismo no podemos recoger respuestas. Inténtalo más tarde.")
  }
  if (!allow(clientIp(request))) return fail(429, "Has enviado varias respuestas seguidas. Espera unos minutos.")

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return fail(400, "Cuerpo no válido")

  // Campo trampa: nadie lo ve, así que solo lo rellena un robot. Se le dice que sí y no se guarda nada.
  if (str(body.website, 1)) return NextResponse.json({ ok: true })

  const answers = body.audience === "publico" ? fanAnswers(body) : promoterAnswers(body)
  if (!Object.values(answers).some((v) => v?.length)) return fail(400, "Respuesta vacía")

  const entry = {
    at: new Date().toISOString(),
    audience: body.audience === "publico" ? "publico" : "promotora",
    lang: body.lang === "ca" ? "ca" : "es",
    ref: str(body.ref, 80) || null,
    ...answers,
    email: str(body.email, 200) || null,
    privacyAccepted: body.privacyAccepted === true,
  }

  if (entry.email && !entry.privacyAccepted) {
    return fail(400, "Para dejarnos tu correo tienes que aceptar la política de privacidad.")
  }

  try {
    const dir = path.join(process.cwd(), "data")
    await mkdir(dir, { recursive: true })
    await appendFile(path.join(dir, "landing-survey.jsonl"), JSON.stringify(entry) + "\n", "utf8")
  } catch (err) {
    console.error("[landing-survey] no se pudo guardar en disco", err)
  }

  if (webhook) {
    try {
      // El secreto evita que cualquiera que encuentre la URL del script escriba en la hoja.
      await appendToSheet(webhook, { ...entry, secret: process.env.LANDING_SURVEY_WEBHOOK_SECRET ?? "" })
    } catch (err) {
      console.error("[landing-survey] el webhook falló", err)
      return fail(502, "No se pudo enviar. Inténtalo otra vez en un momento.")
    }
  }

  return NextResponse.json({ ok: true })
}
