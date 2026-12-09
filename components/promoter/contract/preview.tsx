"use client"

/** El contrato tal como se leerá: mismas partes, mismo orden y mismo aspecto que el PDF. */
import { Fragment } from "react"
import { EDITORIAL_CARD } from "@/components/ui/editorial"
import type { ContractParty, ContractType } from "@/lib/api/contracts"
import { WITHHOLDING_LABEL, hasPerformance, longDate, money, toNumber, withheldAmount, type ContractForm } from "./form"
import { DEFAULT_LAYOUT, LOGO_ALIGN, LOGO_HEIGHT, useLogo } from "./layout"
import { tokenValues, type Token } from "./tokens"

/** Los mismos títulos que escribe el PDF cuando no se pone uno propio. */
const DOCUMENT_TITLE: Record<ContractType, string> = {
  PERFORMANCE: "actuación en directo",
  REPRESENTATION: "representación artística",
  TICKETING: "venta de entradas",
  PRIVATE_FESTIVAL: "festival privado",
}

const gap = <span className="text-[#FF3B00]">[sin rellenar]</span>

/** Sustituye los datos entre corchetes; los que no tienen valor se ven en naranja. */
function Filled({ text, values }: { text: string; values: Record<Token, string> }) {
  return (
    <>
      {text.split(/(\[[^\[\]]+\])/).map((part, i) => {
        const key = part.slice(1, -1)
        if (!part.startsWith("[") || !(key in values)) return <Fragment key={i}>{part}</Fragment>
        const value = values[key as Token]
        return value ? <Fragment key={i}>{value}</Fragment> : <span key={i} className="text-[#FF3B00]">{part}</span>
      })}
    </>
  )
}

function Party({ title, party }: { title: string; party: ContractParty }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase text-black/65">{title}</p>
      <p className="font-semibold">{party.name ?? gap}</p>
      {party.taxId && <p>NIF/CIF {party.taxId}</p>}
      {party.address && <p>{party.address}</p>}
      {party.signatoryName && <p>Firma: {party.signatoryName}{party.signatoryRole && `, ${party.signatoryRole}`}</p>}
      {party.email && <p>{party.email}</p>}
    </div>
  )
}

export function ContractPreview({ form, type, reference, artistName }: {
  form: ContractForm
  type: ContractType
  reference?: string
  artistName?: string
}) {
  const layout = form.layout ?? DEFAULT_LAYOUT
  const logo = useLogo(layout.logoPosition === "NONE" ? null : layout.logoId)
  const values = tokenValues(form, artistName)
  const fee = toNumber(form.feeAmount)
  const withheld = withheldAmount(form)
  const heading = "border-b pb-1 text-sm font-black uppercase"
  const accent = { color: layout.accentColor, borderColor: layout.accentColor }

  return (
    <article className={`space-y-5 p-5 text-sm text-black sm:p-8 ${EDITORIAL_CARD}`}>
      {logo && (
        // eslint-disable-next-line @next/next/no-img-element -- imagen incrustada (data URL)
        <img src={logo} alt="" className={`block max-w-full object-contain ${LOGO_ALIGN[layout.logoPosition]}`} style={{ height: LOGO_HEIGHT[layout.logoSize] }} />
      )}
      <header className="text-center">
        <p className="text-lg font-black uppercase" style={{ color: layout.accentColor }}>{layout.title || `Contrato de ${DOCUMENT_TITLE[type]}`}</p>
        {reference && <p className="text-black/65">Ref: {reference}</p>}
      </header>
      {layout.intro && <p className="whitespace-pre-wrap"><Filled text={layout.intro} values={values} /></p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Party title="Parte A" party={form.partyA} />
        <Party title="Parte B" party={form.partyB} />
      </div>

      {hasPerformance(type) && (
        <div className="space-y-1">
          <p className={heading} style={accent}>Actuación</p>
          <p>Recinto: {form.venue || gap}</p>
          <p>Fecha: {form.eventDate ? longDate(form.eventDate) : gap}{form.showTime && ` · ${form.showTime}`}</p>
          {form.duration && <p>Duración aproximada: {form.duration} minutos</p>}
        </div>
      )}

      <div className="space-y-1">
        <p className={heading} style={accent}>Condiciones económicas</p>
        <p>Caché: {fee !== null ? money(fee, form.feeCurrency) : gap}</p>
        {form.paymentTerms.map((t, i) => (
          <p key={i}>· {t.percentage} % — {t.description || `Pago ${i + 1}`} ({t.method})</p>
        ))}
        {form.withholdingType !== "NONE" && (
          <p>
            {WITHHOLDING_LABEL[form.withholdingType]}{form.withholdingRate && ` ${form.withholdingRate} %`}
            {withheld !== null && `: ${money(withheld, form.feeCurrency)}`}
          </p>
        )}
      </div>

      <div className="space-y-3">
        <p className={heading} style={accent}>Cláusulas</p>
        {form.clauses.length === 0 && <p>{gap}</p>}
        {form.clauses.map((c, i) => (
          <div key={i}>
            <p className="font-semibold">{i + 1}. <Filled text={c.title} values={values} /></p>
            <p className="whitespace-pre-wrap">{c.content ? <Filled text={c.content} values={values} /> : gap}</p>
          </div>
        ))}
      </div>

      <p>
        En {form.contractCity || "_______"}, a {form.contractDate ? longDate(form.contractDate) : "_______"}
        {form.jurisdiction && ` · Jurisdicción: ${form.jurisdiction}`}
      </p>
      {layout.footer && <p className="border-t border-black/20 pt-2 text-center text-xs text-black/65">{layout.footer}</p>}
    </article>
  )
}
