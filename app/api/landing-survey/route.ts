import { NextResponse } from "next/server"
import { appendFile, mkdir } from "fs/promises"
import path from "path"

// Respuestas de la encuesta de la landing para promotoras.
// - Siempre se guardan, una por línea, en data/landing-survey.jsonl (fuera de git).
// - Si existe LANDING_SURVEY_WEBHOOK_URL (la web app de Google Apps Script que añade
//   una fila a la hoja de cálculo: docs/LANDING_SURVEY_SHEETS.md), también se envían allí.

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 10).map((x) => x.slice(0, 80)) : [])

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return NextResponse.json({ error: "Cuerpo no válido" }, { status: 400 })

  const entry = {
    at: new Date().toISOString(),
    ref: str(body.ref, 80) || null,
    shows: str(body.shows, 40) || null,
    tools: list(body.tools),
    pain: str(body.pain, 2000),
    features: list(body.features).slice(0, 3),
    price: str(body.price, 40) || null,
    wantsFeature: str(body.wantsFeature, 40) || null,
    featureIdea: str(body.featureIdea, 2000),
    pilot: str(body.pilot, 40) || null,
    email: str(body.email, 200) || null,
  }

  if (!entry.shows && !entry.tools.length && !entry.pain && !entry.features.length && !entry.price && !entry.wantsFeature && !entry.pilot) {
    return NextResponse.json({ error: "Respuesta vacía" }, { status: 400 })
  }

  try {
    const dir = path.join(process.cwd(), "data")
    await mkdir(dir, { recursive: true })
    await appendFile(path.join(dir, "landing-survey.jsonl"), JSON.stringify(entry) + "\n", "utf8")
  } catch (err) {
    console.error("[landing-survey] no se pudo guardar en disco", err)
  }

  const webhook = process.env.LANDING_SURVEY_WEBHOOK_URL
  if (webhook) {
    try {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // El secreto evita que cualquiera que encuentre la URL del script escriba en la hoja.
        body: JSON.stringify({ ...entry, secret: process.env.LANDING_SURVEY_WEBHOOK_SECRET ?? "" }),
        redirect: "follow",
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const out = (await res.json().catch(() => null)) as { ok?: boolean } | null
      if (!out?.ok) throw new Error("el script rechazó la respuesta (¿secreto distinto?)")
    } catch (err) {
      console.error("[landing-survey] el webhook falló", err)
      return NextResponse.json({ error: "No se pudo enviar" }, { status: 502 })
    }
  }

  return NextResponse.json({ ok: true })
}
