"use client"

import Link from "next/link"
import { useState } from "react"
import { sendLandingSurvey } from "@/lib/api/landing"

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

const INPUT =
  "mt-3 w-full border border-black bg-white p-3 font-mono text-sm placeholder:text-black/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"

function Chip({ label, selected, disabled, onClick }: { label: string; selected: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={`min-h-11 border border-black px-4 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        selected ? "bg-black text-white" : "bg-white text-black hover:bg-[#F4F1EA]"
      }`}
    >
      {label}
    </button>
  )
}

function Question({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="text-lg font-black">
        {title} {hint && <span className="font-normal text-black/65">{hint}</span>}
      </legend>
      {children}
    </fieldset>
  )
}

export function LandingSurvey({ callUrl }: { callUrl: string | null }) {
  const [shows, setShows] = useState<string | null>(null)
  const [tools, setTools] = useState<string[]>([])
  const [pain, setPain] = useState("")
  const [features, setFeatures] = useState<string[]>([])
  const [price, setPrice] = useState<string | null>(null)
  const [wants, setWants] = useState<string | null>(null)
  const [wish, setWish] = useState("")
  const [pilot, setPilot] = useState<string | null>(null)
  const [email, setEmail] = useState("")
  const [privacyAccepted, setPrivacyAccepted] = useState(false)
  const [website, setWebsite] = useState("")
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle")
  const [error, setError] = useState<string | null>(null)

  const toggle = (list: string[], set: (v: string[]) => void, value: string, max?: number) => {
    if (list.includes(value)) set(list.filter((x) => x !== value))
    else if (!max || list.length < max) set([...list, value])
  }

  const empty = !shows && tools.length === 0 && !pain.trim() && features.length === 0 && !price && !wants && !pilot

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (empty || status === "sending") return
    setStatus("sending")
    setError(null)
    // ?ref=nombre-promotora en el enlace que se envía a cada una.
    const ref = new URLSearchParams(window.location.search).get("ref")
    try {
      await sendLandingSurvey({
        shows,
        tools,
        pain: pain.trim(),
        features,
        price,
        wantsFeature: wants,
        featureIdea: wants === "Sí" ? wish.trim() : "",
        pilot,
        email: email.trim(),
        privacyAccepted,
        website,
        ref,
      })
      setStatus("sent")
    } catch (err) {
      // Lo escrito sigue en el formulario para reintentarlo.
      setError(err instanceof TypeError ? "No hay conexión. Inténtalo otra vez en un momento." : (err as Error).message)
      setStatus("idle")
    }
  }

  if (status === "sent") {
    return (
      <div className="mt-10 border-2 border-black bg-[#F4F1EA] p-8" role="status">
        <p className="font-mono text-xs uppercase tracking-[0.12em]">[ ✓ ] Recibido</p>
        <p className="mt-3 text-[26px] font-black">Gracias. Te escribimos esta semana.</p>
        {callUrl && (
          <a
            href={callUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-11 items-center border border-black bg-white px-5 py-3.5 font-bold hover:bg-white/70"
          >
            Reservar una llamada de 20 min →
          </a>
        )}
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="mt-10 flex flex-col gap-9">
      <Question title="1. ¿Cuántos shows producís al año?">
        <div className="mt-3 flex flex-wrap gap-2">
          {Q1.map((o) => (
            <Chip key={o} label={o} selected={shows === o} onClick={() => setShows(shows === o ? null : o)} />
          ))}
        </div>
      </Question>

      <Question title="2. ¿Con qué os organizáis hoy?" hint="(varias)">
        <div className="mt-3 flex flex-wrap gap-2">
          {Q2.map((o) => (
            <Chip key={o} label={o} selected={tools.includes(o)} onClick={() => toggle(tools, setTools, o)} />
          ))}
        </div>
      </Question>

      <div>
        <label htmlFor="survey-pain" className="text-lg font-black">3. ¿Qué es lo que más tiempo os quita?</label>
        <textarea
          id="survey-pain"
          rows={3}
          maxLength={2000}
          value={pain}
          onChange={(e) => setPain(e.target.value)}
          placeholder="Cuéntanoslo con tus palabras"
          className={`${INPUT} resize-y`}
        />
      </div>

      <Question title="4. Elige las 3 funciones que más te interesan">
        <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-black/65" aria-live="polite">
          Elegidas: {features.length} / {MAX_Q4}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {Q4.map((o) => {
            const sel = features.includes(o)
            return (
              <Chip
                key={o}
                label={o}
                selected={sel}
                disabled={!sel && features.length >= MAX_Q4}
                onClick={() => toggle(features, setFeatures, o, MAX_Q4)}
              />
            )
          })}
        </div>
      </Question>

      <Question title="5. ¿Cuánto pagaríais al mes por GresK?" hint="(orientativo)">
        <div className="mt-3 flex flex-wrap gap-2">
          {PRICES.map((o) => (
            <Chip key={o} label={o} selected={price === o} onClick={() => setPrice(price === o ? null : o)} />
          ))}
        </div>
      </Question>

      <Question title="6. ¿Te gustaría que creáramos alguna funcionalidad nueva para ti?">
        <div className="mt-3 flex flex-wrap gap-2">
          {WISH.map((o) => (
            <Chip key={o} label={o} selected={wants === o} onClick={() => setWants(wants === o ? null : o)} />
          ))}
        </div>
        {wants === "Sí" && (
          <div className="mt-4">
            <label htmlFor="survey-wish" className="font-bold">¿Cuál? Cuéntanos qué necesitas</label>
            <textarea
              id="survey-wish"
              rows={3}
              maxLength={2000}
              value={wish}
              onChange={(e) => setWish(e.target.value)}
              placeholder="Por ejemplo: venta de merchandising, gestión de viajes de la banda…"
              className={`${INPUT} resize-y`}
            />
          </div>
        )}
      </Question>

      <Question title="7. ¿Te interesaría probarlo como promotora piloto?">
        <div className="mt-3 flex flex-wrap gap-2">
          {Q5.map((o) => (
            <Chip key={o} label={o} selected={pilot === o} onClick={() => setPilot(pilot === o ? null : o)} />
          ))}
        </div>
      </Question>

      <div>
        <label htmlFor="survey-email" className="text-lg font-black">
          Tu correo <span className="font-normal text-black/65">(opcional)</span>
        </label>
        <input
          id="survey-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@promotora.com"
          className={`${INPUT} min-h-11`}
        />
        <label className="mt-4 flex items-start gap-3 text-[15px] leading-normal">
          <input
            type="checkbox"
            checked={privacyAccepted}
            required={email.trim() !== ""}
            onChange={(e) => setPrivacyAccepted(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-black"
          />
          <span>
            He leído y acepto la{" "}
            <Link href="/privacidad" target="_blank" className="font-bold underline underline-offset-4">política de privacidad</Link>.{" "}
            <span className="text-black/65">Hace falta solo si dejas tu correo: lo usaremos para contestarte sobre GresK.</span>
          </span>
        </label>
      </div>

      {/* Campo trampa: fuera de la vista, del teclado y de los lectores de pantalla. */}
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>
          No rellenes este campo
          <input name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      {error && <p className="font-bold text-[#C42E00]" role="alert">{error}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={empty || status === "sending"}
          className="min-h-11 bg-black px-7 py-4 text-base font-bold text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {status === "sending" ? "Enviando…" : "Enviar respuestas →"}
        </button>
        {callUrl && (
          <a href={callUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">
            o reserva una llamada de 20 min
          </a>
        )}
      </div>
    </form>
  )
}
