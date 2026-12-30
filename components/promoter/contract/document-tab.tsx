import { HelpTip } from "@/components/ui/help-tip"
import { ClauseFields, FIELD, Field, LegalFields, PartyFields, PaymentFields, PerformanceFields, Section, WithholdingFields } from "@/components/promoter/contract/fields"
import { hasPerformance, type ContractForm } from "@/components/promoter/contract/form"
import { ContractPreview } from "@/components/promoter/contract/preview"
import { LayoutFields } from "@/components/promoter/contract/layout-fields"
import { DEFAULT_LAYOUT } from "@/components/promoter/contract/layout"
import type { PromoterArtist } from "@/lib/api/types/artist"
import type { ShowResponse } from "@/lib/api/types/show"
import type { RiderResponse } from "@/lib/api/types/rider"
import type { ContractResponse } from "@/lib/api/types/contract"

/** El contrato en sí: a qué está vinculado y, en borrador, todos sus apartados. */
export function ContractDocument({ contract, form, change, editable, busy, artists, shows, riders, onChooseProduction }: {
  contract: ContractResponse
  form: ContractForm
  change: (patch: Partial<ContractForm>) => void
  editable: boolean
  busy: boolean
  artists: PromoterArtist[]
  shows: ShowResponse[]
  riders: RiderResponse[]
  onChooseProduction: (showId: string) => void
}) {
  const artist = artists.find((a) => a.id === form.artistId)
  return (
    <div className="space-y-5">
      <Section title="Vinculado a">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Producción">
            <select value={contract.linkedShowId ?? ""} disabled={busy} onChange={(e) => onChooseProduction(e.target.value)} className={FIELD}>
              <option value="">Sin producción</option>
              {shows.map((s) => <option key={s.id} value={s.id}>{s.name || "Sin nombre"}</option>)}
            </select>
          </Field>
          <Field label="Artista">
            <select value={form.artistId} disabled={!editable} onChange={(e) => change({ artistId: e.target.value, riderId: "" })} className={FIELD}>
              <option value="">Sin artista</option>
              {artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <Field label="Rider">
            <select value={form.riderId} disabled={!editable || !form.artistId} onChange={(e) => change({ riderId: e.target.value })} className={FIELD}>
              <option value="">{form.artistId ? "Sin rider" : "Elige antes el artista"}</option>
              {riders
                .filter((r) => r.artistId === form.artistId && (!r.archived || r.id === form.riderId))
                .map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </Field>
        </div>
      </Section>

      {editable ? (
        <>
          <Section title="Tu empresa (Parte A)">
            <PartyFields party={form.partyA} onChange={(partyA) => change({ partyA })} />
          </Section>
          <Section title="Contraparte (Parte B)">
            <PartyFields party={form.partyB} onChange={(partyB) => change({ partyB })} />
          </Section>
          {hasPerformance(contract.type) && (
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
          <ClauseFields clauses={form.clauses} type={contract.type} onChange={(clauses) => change({ clauses })} />
          <Section title="Datos legales">
            <LegalFields form={form} change={change} />
          </Section>
          <Section title="Aspecto del documento">
            <LayoutFields layout={form.layout ?? DEFAULT_LAYOUT} onChange={(layout) => change({ layout })} />
          </Section>
          <details>
            <summary className="cursor-pointer text-base font-black text-black">Ver el documento</summary>
            <div className="mt-3">
              <ContractPreview form={form} type={contract.type} reference={contract.referenceNumber} artistName={artist?.name} />
            </div>
          </details>
        </>
      ) : (
        <ContractPreview form={form} type={contract.type} reference={contract.referenceNumber} artistName={artist?.name} />
      )}
    </div>
  )
}
