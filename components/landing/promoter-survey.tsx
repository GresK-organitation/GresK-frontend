"use client"

import { useState } from "react"
import { Chip, INPUT, Question, SurveyForm, toggle, type SurveyProps } from "./survey-form"

// Lo que se guarda, siempre en castellano; cómo se lee está en `survey.options` (content/).
const Q1 = ["1–10", "11–30", "31–80", "Más de 80"]
const Q2 = ["Excel / Sheets", "WhatsApp", "Correo", "Otro software", "Papel"]
const Q4 = [
  "Opciones de fecha",
  "Contratos y firma",
  "Riders",
  "Correo con IA",
  "Finanzas y liquidación",
  "Modo evento",
  "Última hora",
  "Datos del público",
]
const PRICES = ["Solo si es gratis", "Menos de 50 €", "50–100 €", "100–200 €", "Más de 200 €"]
const WISH = ["Sí", "No, con esto me basta"]
const Q5 = ["Sí", "Quizá, cuéntame más", "Ahora no"]
const MAX_Q4 = 3

/** Encuesta para promotoras: siete preguntas. */
export function PromoterSurvey({ t, lang, callUrl }: SurveyProps & { callUrl: string | null }) {
  const q = t.promoter
  const label = (option: string) => t.options[option] ?? option
  const [shows, setShows] = useState<string | null>(null)
  const [tools, setTools] = useState<string[]>([])
  const [pain, setPain] = useState("")
  const [features, setFeatures] = useState<string[]>([])
  const [price, setPrice] = useState<string | null>(null)
  const [wants, setWants] = useState<string | null>(null)
  const [wish, setWish] = useState("")
  const [pilot, setPilot] = useState<string | null>(null)

  const empty = !shows && tools.length === 0 && !pain.trim() && features.length === 0 && !price && !wants && !pilot

  return (
    <SurveyForm
      t={t}
      lang={lang}
      id="promoter"
      empty={empty}
      answers={{
        audience: "promotora",
        shows,
        tools,
        pain: pain.trim(),
        features,
        price,
        wantsFeature: wants,
        featureIdea: wants === "Sí" ? wish.trim() : "",
        pilot,
      }}
      emailPlaceholder={q.emailPlaceholder}
      thanks={q.thanks}
      callUrl={callUrl}
    >
      <Question title={q.shows}>
        <div className="mt-3 flex flex-wrap gap-2">
          {Q1.map((o) => (
            <Chip key={o} label={label(o)} selected={shows === o} onClick={() => setShows(shows === o ? null : o)} />
          ))}
        </div>
      </Question>

      <Question title={q.tools} hint={t.several}>
        <div className="mt-3 flex flex-wrap gap-2">
          {Q2.map((o) => (
            <Chip key={o} label={label(o)} selected={tools.includes(o)} onClick={() => setTools(toggle(tools, o))} />
          ))}
        </div>
      </Question>

      <div>
        <label htmlFor="promoter-pain" className="text-lg font-black">{q.pain}</label>
        <textarea
          id="promoter-pain"
          rows={3}
          maxLength={2000}
          value={pain}
          onChange={(e) => setPain(e.target.value)}
          placeholder={t.ownWords}
          className={`${INPUT} resize-y`}
        />
      </div>

      <Question title={q.features}>
        <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-black/65" aria-live="polite">
          {t.picked} {features.length} / {MAX_Q4}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {Q4.map((o) => {
            const sel = features.includes(o)
            return (
              <Chip
                key={o}
                label={label(o)}
                selected={sel}
                disabled={!sel && features.length >= MAX_Q4}
                onClick={() => setFeatures(toggle(features, o, MAX_Q4))}
              />
            )
          })}
        </div>
      </Question>

      <Question title={q.price} hint={q.priceHint}>
        <div className="mt-3 flex flex-wrap gap-2">
          {PRICES.map((o) => (
            <Chip key={o} label={label(o)} selected={price === o} onClick={() => setPrice(price === o ? null : o)} />
          ))}
        </div>
      </Question>

      <Question title={q.wish}>
        <div className="mt-3 flex flex-wrap gap-2">
          {WISH.map((o) => (
            <Chip key={o} label={label(o)} selected={wants === o} onClick={() => setWants(wants === o ? null : o)} />
          ))}
        </div>
        {wants === "Sí" && (
          <div className="mt-4">
            <label htmlFor="promoter-wish" className="font-bold">{q.wishDetail}</label>
            <textarea
              id="promoter-wish"
              rows={3}
              maxLength={2000}
              value={wish}
              onChange={(e) => setWish(e.target.value)}
              placeholder={q.wishPlaceholder}
              className={`${INPUT} resize-y`}
            />
          </div>
        )}
      </Question>

      <Question title={q.pilot}>
        <div className="mt-3 flex flex-wrap gap-2">
          {Q5.map((o) => (
            <Chip key={o} label={label(o)} selected={pilot === o} onClick={() => setPilot(pilot === o ? null : o)} />
          ))}
        </div>
      </Question>
    </SurveyForm>
  )
}
