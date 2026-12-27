/** Encuestas de la landing. No pasan por el backend: las recoge el propio servidor de Next. */
export interface PromoterAnswers {
  audience: "promotora"
  shows: string | null
  tools: string[]
  pain: string
  features: string[]
  price: string | null
  wantsFeature: string | null
  featureIdea: string
  pilot: string | null
}

export interface FanAnswers {
  audience: "publico"
  concerts: string | null
  discovery: string[]
  features: string[]
  /** Funciones que no usaría. */
  unused: string[]
  wouldUse: string | null
  missing: string
}

/** Idioma de la landing. Las opciones elegidas se mandan siempre en castellano. */
export type SurveyLang = "es" | "ca"

export type LandingSurveyAnswers = (PromoterAnswers | FanAnswers) & {
  lang: SurveyLang
  email: string
  /** Obligatoria para dejar el correo. */
  privacyAccepted: boolean
  /** Campo trampa contra robots: una persona no lo ve y llega vacío. */
  website: string
  /** De dónde viene el enlace (`?ref=`): una promotora, una campaña… */
  ref: string | null
}

/** Por qué no se ha podido enviar. El texto lo pone cada idioma (`survey.errors`). */
export type SurveyFailure = "offline" | "invalid" | "tooMany" | "closed" | "failed"

const FAILURES: Record<number, SurveyFailure> = { 400: "invalid", 429: "tooMany", 503: "closed" }

/** Devuelve `null` si se ha enviado. */
export async function sendLandingSurvey(answers: LandingSurveyAnswers): Promise<SurveyFailure | null> {
  const res = await fetch("/api/landing-survey", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(answers),
  }).catch(() => null)
  if (!res) return "offline"
  return res.ok ? null : (FAILURES[res.status] ?? "failed")
}

/** Solo en el servidor: añade una fila a la hoja de cálculo con el script de `docs/LANDING_SURVEY_SHEETS.md`. */
export async function appendToSheet(webhook: string, row: object): Promise<void> {
  const res = await fetch(webhook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(row),
    redirect: "follow",
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const out = (await res.json().catch(() => null)) as { ok?: boolean } | null
  if (!out?.ok) throw new Error("el script rechazó la respuesta (¿secreto distinto?)")
}
