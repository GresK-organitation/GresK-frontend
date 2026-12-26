"use client"

/** Editor de una plantilla; con id «new» crea una. Las de serie se ven pero no se cambian. */
import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  EDITORIAL_BTN_INVERSE,
  EditorialBackLink,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
} from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import { ClauseFields, FIELD, Field, PaymentFields, Section } from "@/components/promoter/contract/fields"
import { TYPE_LABEL, emptyForm, longDate, paymentTotal, type ContractForm } from "@/components/promoter/contract/form"
import { DEFAULT_LAYOUT } from "@/components/promoter/contract/layout"
import { LayoutFields } from "@/components/promoter/contract/layout-fields"
import { ContractPreview } from "@/components/promoter/contract/preview"
import { createBlueprint, getBlueprint, updateBlueprint, getBranding, getCompanyProfile } from "@/lib/api/contract"
import type { ContractType } from "@/lib/api/types/contract"
import { errorMessage, loadFailed, toast } from "@/lib/toast"

/** Datos de ejemplo para ver cómo queda sin tener un contrato real. */
const SAMPLE: Partial<ContractForm> = {
  partyB: { name: "Artista de ejemplo S.L.", taxId: "B00000000", address: null, signatoryName: null, signatoryRole: null, email: null, country: "ES", taxResident: true },
  venue: "Sala de ejemplo",
  eventDate: "2027-05-15",
  showTime: "22:00",
  duration: "90",
  feeAmount: "2500",
  contractCity: "Madrid",
  contractDate: new Date().toLocaleDateString("en-CA"),
}

export default function TemplateEditorPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const isNew = id === "new"

  // La plantilla reutiliza el formulario de contrato: solo usa cláusulas, pagos, jurisdicción y aspecto.
  const [form, setForm] = useState<ContractForm | null>(null)
  const [name, setName] = useState("")
  const [type, setType] = useState<ContractType>("PERFORMANCE")
  const [system, setSystem] = useState(false)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [companyName, setCompanyName] = useState("Tu empresa")

  useEffect(() => {
    getCompanyProfile().then((p) => { if (p?.name) setCompanyName(p.name) }).catch(loadFailed("los datos de tu empresa"))
    if (isNew) {
      getBranding()
        .then((b) => setForm({ ...emptyForm(), layout: { ...DEFAULT_LAYOUT, logoId: b.logoId, accentColor: b.accentColor, footer: b.footerText } }))
        .catch(() => setForm({ ...emptyForm(), layout: DEFAULT_LAYOUT }))
      return
    }
    getBlueprint(id)
      .then((b) => {
        setName(b.name)
        setType(b.type)
        setSystem(b.system)
        setForm({
          ...emptyForm(),
          clauses: b.clauses.map((c, i) => ({ order: i + 1, title: c.title, content: c.content })),
          paymentTerms: b.paymentTerms,
          jurisdiction: b.jurisdiction ?? "",
          layout: b.layout ?? DEFAULT_LAYOUT,
        })
      })
      .catch(() => setFailed(true))
  }, [id, isNew])

  const change = (patch: Partial<ContractForm>) => setForm((f) => (f ? { ...f, ...patch } : f))

  async function save() {
    if (!form) return
    if (!name.trim()) return toast.error("Ponle un nombre a la plantilla")
    if (form.paymentTerms.length > 0 && paymentTotal(form.paymentTerms) !== 100) return toast.error("Los pagos deben sumar 100 %")
    setSaving(true)
    const input = {
      type,
      name: name.trim(),
      clauses: form.clauses.map(({ title, content }) => ({ title, content })),
      paymentTerms: form.paymentTerms,
      jurisdiction: form.jurisdiction || null,
      layout: form.layout,
    }
    try {
      if (isNew) router.replace(`/promoter/contracts/templates/${(await createBlueprint(input)).id}`)
      else await updateBlueprint(id, input)
      toast.success("Plantilla guardada")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo guardar la plantilla"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/contracts/templates" label="PLANTILLAS" />
      <EditorialPageTitle
        eyebrow="Contratos"
        title={isNew ? "Nueva plantilla" : system ? "Plantilla de serie" : "Editar plantilla"}
        help={<HelpTip term="plantilla" />}
        description={system ? "Para cambiarla, duplícala desde la lista." : "Los datos entre corchetes se rellenan solos en cada contrato."}
      />

      {failed && <EmptyBlock title="Plantilla no encontrada" />}
      {!failed && !form && <SkeletonBlock className="h-64" />}

      {form && (
        <div className="space-y-5">
          <fieldset disabled={system} className="space-y-5">
            <Section title="Datos">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nombre">
                  <input value={name} maxLength={160} onChange={(e) => setName(e.target.value)} className={FIELD} />
                </Field>
                <Field label="Tipo de contrato">
                  <select value={type} onChange={(e) => setType(e.target.value as ContractType)} className={FIELD}>
                    {(Object.keys(TYPE_LABEL) as ContractType[]).map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
                  </select>
                </Field>
                <Field label="Jurisdicción por defecto">
                  <input value={form.jurisdiction} onChange={(e) => change({ jurisdiction: e.target.value })} className={FIELD} />
                </Field>
              </div>
            </Section>
            <ClauseFields clauses={form.clauses} type={type} onChange={(clauses) => change({ clauses })} />
            <Section title="Plan de pagos por defecto">
              <PaymentFields form={form} change={change} hideFee />
            </Section>
            <Section title="Aspecto del documento">
              <LayoutFields layout={form.layout ?? DEFAULT_LAYOUT} onChange={(layout) => change({ layout })} />
            </Section>
          </fieldset>

          {!system && (
            <button type="button" onClick={save} disabled={saving} className={EDITORIAL_BTN_INVERSE}>Guardar plantilla</button>
          )}

          <p className="pt-2 text-base font-black text-black">Vista previa con datos de ejemplo ({longDate(SAMPLE.eventDate!)})</p>
          <ContractPreview
            type={type}
            artistName="Artista de ejemplo"
            form={{ ...form, ...SAMPLE, partyA: { ...form.partyA, name: companyName }, jurisdiction: form.jurisdiction || "Madrid" }}
          />
        </div>
      )}
    </PromoterPage>
  )
}
