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

export type LandingSurveyAnswers = (PromoterAnswers | FanAnswers) & {
  email: string
  /** Obligatoria para dejar el correo. */
  privacyAccepted: boolean
  /** Campo trampa contra robots: una persona no lo ve y llega vacío. */
  website: string
  /** De dónde viene el enlace (`?ref=`): una promotora, una campaña… */
  ref: string | null
}

export async function sendLandingSurvey(answers: LandingSurveyAnswers): Promise<void> {
  const res = await fetch("/api/landing-survey", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(answers),
  })
  if (res.ok) return
  const body = (await res.json().catch(() => null)) as { error?: string } | null
  throw new Error(body?.error ?? "No se pudo enviar. Inténtalo otra vez en un momento.")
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
