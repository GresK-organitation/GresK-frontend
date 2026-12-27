"use client"

import { useState } from "react"
import { Chip, INPUT, Question, SurveyForm, toggle, type SurveyProps } from "./survey-form"

const CONCERTS = ["Casi ninguno", "1–3", "4–10", "Más de 10"]
const DISCOVERY = ["Redes sociales", "Amigos", "Spotify u otra música", "Webs de entradas", "Las propias salas", "Prensa o radio"]
// Lo que se guarda, siempre en castellano; cómo se lee está en `survey.options`. Una por cada apartado de la app en la landing (fan-journey.tsx).
const FEATURES = [
  "Descubrir artistas",
  "Ver qué cuenta mi gente",
  "Mi semana de conciertos",
  "Entradas en el móvil",
  "Reseñas de quien estuvo",
  "Pasaporte y ADN musical",
  "Ofertas de última hora",
  "Diario y listas",
  "Pedir artistas en mi ciudad",
]
const WOULD_USE = ["Sí", "Quizá", "No"]
const MAX_FEATURES = 3

/** Encuesta para el público: qué funciones de la app interesan y cuáles no. */
export function FanSurvey({ t, lang }: SurveyProps) {
  const q = t.fan
  const label = (option: string) => t.options[option] ?? option
  const [concerts, setConcerts] = useState<string | null>(null)
  const [discovery, setDiscovery] = useState<string[]>([])
  const [features, setFeatures] = useState<string[]>([])
  const [unused, setUnused] = useState<string[]>([])
  const [wouldUse, setWouldUse] = useState<string | null>(null)
  const [missing, setMissing] = useState("")

  const empty = !concerts && !discovery.length && !features.length && !unused.length && !wouldUse && !missing.trim()

  return (
    <SurveyForm
      t={t}
      lang={lang}
      id="fan"
      empty={empty}
      answers={{ audience: "publico", concerts, discovery, features, unused, wouldUse, missing: missing.trim() }}
      emailPlaceholder={q.emailPlaceholder}
      thanks={q.thanks}
    >
      <Question title={q.concerts}>
        <div className="mt-3 flex flex-wrap gap-2">
          {CONCERTS.map((o) => (
            <Chip key={o} label={label(o)} selected={concerts === o} onClick={() => setConcerts(concerts === o ? null : o)} />
          ))}
        </div>
      </Question>

      <Question title={q.discovery} hint={t.several}>
        <div className="mt-3 flex flex-wrap gap-2">
          {DISCOVERY.map((o) => (
            <Chip key={o} label={label(o)} selected={discovery.includes(o)} onClick={() => setDiscovery(toggle(discovery, o))} />
          ))}
        </div>
      </Question>

      <Question title={q.features}>
        <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-black/65" aria-live="polite">
          {t.picked} {features.length} / {MAX_FEATURES}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {FEATURES.map((o) => (
            <Chip
              key={o}
              label={label(o)}
              selected={features.includes(o)}
              disabled={!features.includes(o) && features.length >= MAX_FEATURES}
              onClick={() => {
                setFeatures(toggle(features, o, MAX_FEATURES))
                setUnused(unused.filter((x) => x !== o))
              }}
            />
          ))}
        </div>
      </Question>

      <Question title={q.unused} hint={t.several}>
        <div className="mt-3 flex flex-wrap gap-2">
          {FEATURES.filter((o) => !features.includes(o)).map((o) => (
            <Chip key={o} label={label(o)} selected={unused.includes(o)} onClick={() => setUnused(toggle(unused, o))} />
          ))}
        </div>
      </Question>

      <Question title={q.wouldUse}>
        <div className="mt-3 flex flex-wrap gap-2">
          {WOULD_USE.map((o) => (
            <Chip key={o} label={label(o)} selected={wouldUse === o} onClick={() => setWouldUse(wouldUse === o ? null : o)} />
          ))}
        </div>
      </Question>

      <div>
        <label htmlFor="fan-missing" className="text-lg font-black">{q.missing}</label>
        <textarea
          id="fan-missing"
          rows={3}
          maxLength={2000}
          value={missing}
          onChange={(e) => setMissing(e.target.value)}
          placeholder={t.ownWords}
          className={`${INPUT} resize-y`}
        />
      </div>
    </SurveyForm>
  )
}
