"use client"

import { useMounted } from "@/hooks/use-mounted"
import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Loader2 } from "lucide-react"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EditorialBackLink,
  EditorialPageTitle,
  PromoterPage,
  editorialTabClass,
} from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import { CompanyForm } from "@/components/promoter/contract/company-form"
import {
  ClauseFields,
  FIELD,
  Field,
  LegalFields,
  PartyFields,
  PaymentFields,
  PerformanceFields,
  Section,
  WithholdingFields,
} from "@/components/promoter/contract/fields"
import {
  EMPTY_PARTY,
  TYPE_LABEL,
  emptyForm,
  hasPerformance,
  missingToSend,
  toPayload,
  type ContractForm,
} from "@/components/promoter/contract/form"
import { ContractPreview } from "@/components/promoter/contract/preview"
import { getMyArtists } from "@/lib/api/artist"
import type { PromoterArtist } from "@/lib/api/types/artist"
import { getShows } from "@/lib/api/show"
import type { ShowResponse } from "@/lib/api/types/show"
import { getBlueprints, createContract, getBranding, getCompanyProfile, getCounterparties, linkContract, updateContract } from "@/lib/api/contract"
import type { Blueprint, ContractType, Counterparty } from "@/lib/api/types/contract"
import { LayoutFields } from "@/components/promoter/contract/layout-fields"
import { DEFAULT_LAYOUT } from "@/components/promoter/contract/layout"
import { errorMessage, loadFailed, toast } from "@/lib/toast"

const TYPES: { value: ContractType; text: string }[] = [
  { value: "PERFORMANCE", text: "Un concierto concreto." },
  { value: "REPRESENTATION", text: "Llevar la carrera del artista." },
  { value: "TICKETING", text: "Venta de entradas." },
  { value: "PRIVATE_FESTIVAL", text: "Actuación en un evento cerrado." },
]

const STEPS = ["Qué y con quién", "Condiciones", "Revisar el documento"] as const

/** Lo escrito se conserva si se recarga la página, hasta que se crea el borrador. */
const STORAGE_KEY = "gresk_contract_new_v1"

interface Saved { type: ContractType; showId: string; form: ContractForm; step: number; blueprintId: string }

const INITIAL: Saved = { type: "PERFORMANCE", showId: "", form: emptyForm(), step: 0, blueprintId: "" }

/** Al elegir producción se rellenan sala, ciudad, fecha y hora (lo ya escrito se sustituye). */
function withShow(s: Saved, id: string, show: ShowResponse | undefined): Saved {
  if (!show) return { ...s, showId: id }
  const date = show.scheduledDate ? new Date(show.scheduledDate) : null
  return {
    ...s,
    showId: id,
    form: {
      ...s.form,
      venue: show.venueBooking?.venueName ?? s.form.venue,
      contractCity: s.form.contractCity || show.venueBooking?.city || "",
      eventDate: date ? date.toLocaleDateString("en-CA") : s.form.eventDate,
      showTime: date ? date.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) : s.form.showTime,
    },
  }
}

export default function NewContractPage() {
  return (
    <Suspense>
      <Draft />
    </Suspense>
  )
}

/** El borrador a medias vive en el navegador: el formulario se pinta cuando ya se puede leer. */
function Draft() {
  const mounted = useMounted()
  const requestedShow = useSearchParams().get("showId")
  return mounted && <NewContract key={requestedShow} requestedShow={requestedShow} />
}

function startDraft(requestedShow: string | null): Saved {
  let start = INITIAL
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (raw && !requestedShow) start = JSON.parse(raw) as Saved
  } catch { /* sin almacenamiento: se empieza de cero */ }
  const today = new Date().toLocaleDateString("en-CA")
  return { ...start, form: { ...emptyForm(), ...start.form, contractDate: start.form.contractDate || today } }
}

/**
 * Copia la plantilla elegida: cláusulas, pagos, jurisdicción y aspecto. El logo y el color son siempre
 * los de la promotora; de la plantilla salen la colocación y los textos.
 */
function withBlueprint(s: Saved, blueprint: Blueprint): Saved {
  const brand = s.form.layout ?? DEFAULT_LAYOUT
  const own = blueprint.layout
  return {
    ...s,
    blueprintId: blueprint.id,
    form: {
      ...s.form,
      clauses: blueprint.clauses.map((c, i) => ({ order: i + 1, title: c.title, content: c.content })),
      paymentTerms: blueprint.paymentTerms.length ? blueprint.paymentTerms : s.form.paymentTerms,
      jurisdiction: blueprint.jurisdiction ?? s.form.jurisdiction,
      layout: !own ? brand : { ...own, logoId: brand.logoId, accentColor: brand.accentColor, footer: own.footer ?? brand.footer },
    },
  }
}

/** Mientras no se haya elegido una plantilla del tipo actual, se usa la de sistema. */
function withDefaultBlueprint(s: Saved, blueprints: Blueprint[]): Saved {
  if (blueprints.some((b) => b.id === s.blueprintId && b.type === s.type)) return s
  const system = blueprints.find((b) => b.type === s.type && b.system)
  return system ? withBlueprint(s, system) : s
}

function NewContract({ requestedShow }: { requestedShow: string | null }) {
  const router = useRouter()

  const [state, setState] = useState(() => startDraft(requestedShow))
  const [artists, setArtists] = useState<PromoterArtist[]>([])
  const [shows, setShows] = useState<ShowResponse[]>([])
  const [counterparties, setCounterparties] = useState<Counterparty[]>([])
  const [hasCompany, setHasCompany] = useState<boolean | null>(null)
  const [creating, setCreating] = useState(false)
  const [blueprints, setBlueprints] = useState<Blueprint[]>([])
  /** Si algo falla tras crear el contrato, reintentar no crea un segundo. */
  const createdId = useRef<string | null>(null)
  /** La contraparte que rellenó la app: solo esa se sustituye al cambiar de artista. */
  const autofilled = useRef<string | null>(null)

  const change = (patch: Partial<ContractForm>) =>
    setState((s) => ({ ...s, form: { ...s.form, ...patch } }))

  useEffect(() => {
    getMyArtists().then(setArtists).catch(loadFailed("los artistas"))
    getBlueprints()
      .then((all) => {
        setBlueprints(all)
        setState((s) => withDefaultBlueprint(s, all))
      })
      .catch(loadFailed("las plantillas"))
    getBranding()
      .then((brand) => setState((s) => {
        if (s.form.layout?.logoId) return s
        const layout = s.form.layout ?? DEFAULT_LAYOUT
        return { ...s, form: { ...s.form, layout: { ...layout, logoId: brand.logoId, accentColor: brand.accentColor, footer: layout.footer ?? brand.footerText } } }
      }))
      .catch(loadFailed("tu marca"))
    getCounterparties().then(setCounterparties).catch(loadFailed("las contrapartes anteriores"))
    getCompanyProfile()
      .then((profile) => {
        setHasCompany(!!profile?.name)
        if (!profile) return
        setState((s) => !s.form.partyA.name
          ? { ...s, form: { ...s.form, partyA: profile } }
          : s)
      })
      .catch(loadFailed("los datos de tu empresa"))
    getShows()
      .then((all) => {
        const open = all.filter((s) => s.status !== "CANCELADO" && s.status !== "LIQUIDADO")
        setShows(open)
        // Llegada desde la ficha de una producción (?showId=…).
        const asked = open.find((s) => s.id === requestedShow)
        if (asked) setState((s) => withShow(s, asked.id, asked))
      })
      .catch(loadFailed("las producciones"))
  }, [requestedShow])

  useEffect(() => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch { /* sin almacenamiento */ }
  }, [state])

  function chooseShow(id: string) {
    const show = shows.find((s) => s.id === id)
    setState((s) => withShow(s, id, show))
  }

  /** Al elegir artista: su última contraparte (o su contacto) y su caché orientativo. */
  function chooseArtist(id: string) {
    const artist = artists.find((a) => a.id === id)
    const previous = counterparties.find((c) => c.artistId === id)?.party
    const suggested = artist
      ? previous ?? { ...EMPTY_PARTY, name: artist.name, email: artist.contact?.includes("@") ? artist.contact : null }
      : null
    const current = state.form.partyB
    const replace = suggested && (!current.name || JSON.stringify(current) === autofilled.current)
    if (replace) autofilled.current = JSON.stringify(suggested)
    change({
      artistId: id,
      riderId: "",
      partyB: replace ? suggested : current,
      feeAmount: state.form.feeAmount || (artist?.feeMin ? String(artist.feeMin) : ""),
    })
  }

  function goTo(step: number) {
    setState((s) => ({ ...s, step }))
    window.scrollTo({ top: 0 })
  }

  async function handleCreate() {
    setCreating(true)
    try {
      const id = createdId.current ?? (await createContract({ type: state.type, partyAName: state.form.partyA.name })).id
      createdId.current = id
      await updateContract(id, toPayload(state.form, state.type))
      if (state.showId) {
        await linkContract(id, { showId: state.showId }).catch(() =>
          toast.error("El contrato se creó, pero no se pudo vincular a la producción. Hazlo desde su ficha."))
      }
      sessionStorage.removeItem(STORAGE_KEY)
      router.push(`/promoter/contracts/${id}`)
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo crear el contrato"))
      setCreating(false)
    }
  }

  const missing = useMemo(() => missingToSend(state.form, state.type), [state])

  const { form, type, step } = state
  const previousForArtist = counterparties.filter((c) => !form.artistId || c.artistId === form.artistId || !c.artistId)

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/contracts" label="CONTRATOS" />
      <EditorialPageTitle eyebrow="Contratos" title="Nuevo contrato" help={<HelpTip term="contrato" />} />

      <nav aria-label="Pasos" className="mb-6 flex flex-wrap gap-2">
        {STEPS.map((label, i) => (
          <button key={label} type="button" onClick={() => goTo(i)} aria-current={step === i ? "step" : undefined} className={editorialTabClass(step === i)}>
            {i + 1}. {label}
          </button>
        ))}
      </nav>

      <div className="space-y-5">
        {step === 0 && (
          <>
            <Section title="Tipo de contrato" help={<HelpTip term="tipocontrato" />}>
              <div className="grid gap-3 sm:grid-cols-2">
                {TYPES.map((t) => (
                  <label key={t.value} className={`flex cursor-pointer items-start gap-3 border p-4 ${type === t.value ? "border-black bg-[#F4F1EA]" : "border-black/30"}`}>
                    <input type="radio" name="type" checked={type === t.value} onChange={() => setState((s) => withDefaultBlueprint({ ...s, type: t.value }, blueprints))} className="mt-1 accent-black" />
                    <span>
                      <span className="block text-sm font-black text-black">{TYPE_LABEL[t.value]}</span>
                      <span className="block text-xs text-black/70">{t.text}</span>
                    </span>
                  </label>
                ))}
              </div>
            </Section>

            <Section title="Plantilla" help={<HelpTip term="plantilla" />}>
              <Field label="Empezar desde">
                <select
                  value={state.blueprintId}
                  onChange={(e) => { const b = blueprints.find((x) => x.id === e.target.value); if (b) setState((s) => withBlueprint(s, b)) }}
                  className={FIELD}
                >
                  {blueprints.filter((b) => b.type === type).map((b) => (
                    <option key={b.id} value={b.id}>{b.name}{b.system ? " (de serie)" : ""} · {b.clauses.length} cláusulas</option>
                  ))}
                </select>
              </Field>
              <p className="text-xs text-black/65">Cambiar de plantilla sustituye las cláusulas que hayas escrito.</p>
            </Section>

            <Section title="Para qué y con quién">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Producción (opcional)">
                  <select value={state.showId} onChange={(e) => chooseShow(e.target.value)} className={FIELD}>
                    <option value="">Sin producción</option>
                    {shows.map((s) => <option key={s.id} value={s.id}>{s.name || "Sin nombre"}</option>)}
                  </select>
                </Field>
                <Field label="Artista (opcional)">
                  <select value={form.artistId} onChange={(e) => chooseArtist(e.target.value)} className={FIELD}>
                    <option value="">Sin artista</option>
                    {artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </Field>
              </div>
              {previousForArtist.length > 0 && (
                <Field label="Reutilizar una contraparte anterior">
                  <select
                    value=""
                    onChange={(e) => { const c = previousForArtist[Number(e.target.value)]; if (c) change({ partyB: c.party }) }}
                    className={FIELD}
                  >
                    <option value="">Elegir…</option>
                    {previousForArtist.map((c, i) => <option key={i} value={i}>{c.party.name}{c.party.taxId ? ` · ${c.party.taxId}` : ""}</option>)}
                  </select>
                </Field>
              )}
              <p className="text-sm font-black text-black">Contraparte (Parte B)</p>
              <PartyFields party={form.partyB} onChange={(partyB) => change({ partyB })} />
            </Section>

            <Section title="Tu empresa (Parte A)">
              {hasCompany === false && (
                <>
                  <p className="text-sm text-black/70">Rellénalo una vez y aparecerá en todos tus contratos nuevos.</p>
                  <CompanyForm initial={form.partyA} onSaved={(p) => { setHasCompany(true); change({ partyA: p }) }} />
                </>
              )}
              {hasCompany && (
                <p className="text-sm text-black">
                  <strong>{form.partyA.name}</strong>{form.partyA.taxId && ` · ${form.partyA.taxId}`}{" "}
                  <Link href="/promoter/contracts/company" className="font-semibold underline underline-offset-4">Cambiar mis datos y mi marca</Link>
                </p>
              )}
            </Section>
          </>
        )}

        {step === 1 && (
          <>
            {hasPerformance(type) && (
              <Section title="Actuación">
                <PerformanceFields form={form} change={change} />
              </Section>
            )}
            <Section title="Caché y pagos" help={<HelpTip term="cache" />}>
              <PaymentFields form={form} change={change} />
            </Section>
            <Section title="Retención de impuestos" help={<HelpTip term="retencion" />}>
              <WithholdingFields form={form} change={change} />
            </Section>
            <Section title="Datos legales">
              <LegalFields form={form} change={change} />
            </Section>
          </>
        )}

        {step === 2 && (
          <>
            {missing.length > 0 && (
              <p className="border border-[#FF3B00] bg-white px-4 py-3 text-sm text-black">
                <strong>Antes de enviarlo faltará:</strong> {missing.join(", ")}. Puedes crear el borrador igualmente.
              </p>
            )}
            <ClauseFields clauses={form.clauses} type={type} onChange={(clauses) => change({ clauses })} />
            <Section title="Aspecto del documento">
              <LayoutFields layout={form.layout ?? DEFAULT_LAYOUT} onChange={(layout) => change({ layout })} />
            </Section>
            <p className="pt-4 text-base font-black text-black">Así quedará</p>
            <ContractPreview form={form} type={type} artistName={artists.find((a) => a.id === form.artistId)?.name} />
          </>
        )}
      </div>

      <div className="mt-8 flex items-center justify-between border-t-2 border-black pt-6">
        <button type="button" onClick={() => goTo(step - 1)} disabled={step === 0} className={EDITORIAL_BTN}>← Atrás</button>
        {step < 2 ? (
          <button type="button" onClick={() => goTo(step + 1)} className={EDITORIAL_BTN_INVERSE}>Siguiente →</button>
        ) : (
          <button type="button" onClick={handleCreate} disabled={creating} className={EDITORIAL_BTN_INVERSE}>
            {creating && <Loader2 className="h-4 w-4 animate-spin" />}
            Crear borrador
          </button>
        )}
      </div>
    </PromoterPage>
  )
}
