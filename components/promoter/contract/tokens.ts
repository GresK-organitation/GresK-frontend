/**
 * Datos que se escriben entre corchetes en un texto («[Recinto]») y se sustituyen al mostrar el contrato.
 * La misma lista está en el backend (ContractTokens.java), que es quien genera el PDF y el enlace público.
 */
import type { ContractForm } from "./form"
import { longDate, money, toNumber } from "./form"

export const TOKENS = [
  "Tu empresa", "NIF de tu empresa", "Contraparte", "NIF de la contraparte", "Artista", "Recinto",
  "Fecha de la actuación", "Hora", "Duración", "Caché", "Ciudad de firma", "Jurisdicción",
] as const

export type Token = (typeof TOKENS)[number]

export function tokenValues(form: ContractForm, artistName?: string): Record<Token, string> {
  const fee = toNumber(form.feeAmount)
  return {
    "Tu empresa": form.partyA.name ?? "",
    "NIF de tu empresa": form.partyA.taxId ?? "",
    "Contraparte": form.partyB.name ?? "",
    "NIF de la contraparte": form.partyB.taxId ?? "",
    "Artista": artistName ?? form.partyB.name ?? "",
    "Recinto": form.venue,
    "Fecha de la actuación": form.eventDate ? longDate(form.eventDate) : "",
    "Hora": form.showTime,
    "Duración": form.duration ? `${form.duration} minutos` : "",
    "Caché": fee === null ? "" : money(fee, form.feeCurrency),
    "Ciudad de firma": form.contractCity,
    "Jurisdicción": form.jurisdiction,
  }
}

/** Datos usados en las cláusulas o en la introducción que todavía no tienen valor. */
export function unfilledTokens(form: ContractForm, artistName?: string): Token[] {
  const text = [form.layout?.intro ?? "", ...form.clauses.flatMap((c) => [c.title, c.content])].join("\n")
  const values = tokenValues(form, artistName)
  return TOKENS.filter((t) => text.includes(`[${t}]`) && !values[t])
}
