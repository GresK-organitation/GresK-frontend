"use client"

import Link from "next/link"
import { useState } from "react"
import { sendLandingSurvey } from "@/lib/api/landing"
import type { FanAnswers, PromoterAnswers } from "@/lib/api/landing"

// Lo común a las dos encuestas de la landing: botones de respuesta, correo, privacidad y envío.

export const INPUT =
  "mt-3 w-full border border-black bg-white p-3 font-mono text-sm placeholder:text-black/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"

export function Chip({ label, selected, disabled, onClick }: { label: string; selected: boolean; disabled?: boolean; onClick: () => void }) {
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

export function Question({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="text-lg font-black">
        {title} {hint && <span className="font-normal text-black/65">{hint}</span>}
      </legend>
      {children}
    </fieldset>
  )
}

/** Marca o desmarca `value`; con `max`, no deja pasar de ahí. */
export function toggle(list: string[], value: string, max = Infinity): string[] {
  if (list.includes(value)) return list.filter((x) => x !== value)
  return list.length < max ? [...list, value] : list
}

interface SurveyFormProps {
  /** Prefijo de los campos: las dos encuestas están a la vez en la página. */
  id: string
  /** Sin ninguna respuesta no se puede enviar. */
  empty: boolean
  answers: FanAnswers | PromoterAnswers
  emailPlaceholder: string
  thanks: string
  callUrl?: string | null
  children: React.ReactNode
}

export function SurveyForm({ id, empty, answers, emailPlaceholder, thanks, callUrl = null, children }: SurveyFormProps) {
  const [email, setEmail] = useState("")
  const [privacyAccepted, setPrivacyAccepted] = useState(false)
  const [website, setWebsite] = useState("")
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle")
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (empty || status === "sending") return
    setStatus("sending")
    setError(null)
    // ?ref= en el enlace dice de dónde viene cada respuesta.
    const ref = new URLSearchParams(window.location.search).get("ref")
    try {
      await sendLandingSurvey({ ...answers, email: email.trim(), privacyAccepted, website, ref })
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
        <p className="mt-3 text-[26px] font-black">{thanks}</p>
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
      {children}

      <div>
        <label htmlFor={`${id}-email`} className="text-lg font-black">
          Tu correo <span className="font-normal text-black/65">(opcional)</span>
        </label>
        <input
          id={`${id}-email`}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={emailPlaceholder}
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
