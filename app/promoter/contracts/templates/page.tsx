"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialBackLink,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
} from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import { RowMenu, type RowAction } from "@/components/promoter/list-toolbar"
import { TYPE_LABEL } from "@/components/promoter/contract/form"
import { createBlueprint, deleteBlueprint, getBlueprints } from "@/lib/api/contract"
import type { Blueprint } from "@/lib/api/types/contract"
import { errorMessage, toast } from "@/lib/toast"

export default function TemplatesPage() {
  const router = useRouter()
  const [templates, setTemplates] = useState<Blueprint[] | null>(null)
  const [error, setError] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    getBlueprints().then(setTemplates).catch(() => setError(true))
  }, [])

  async function run(id: string, action: () => Promise<void>, failure: string) {
    setBusyId(id)
    try {
      await action()
    } catch (e) {
      toast.error(errorMessage(e, failure))
    } finally {
      setBusyId(null)
    }
  }

  const duplicate = (t: Blueprint) =>
    run(t.id, async () => {
      const copy = await createBlueprint({
        type: t.type,
        name: `${t.name} (copia)`.slice(0, 160),
        clauses: t.clauses,
        paymentTerms: t.paymentTerms,
        jurisdiction: t.jurisdiction,
        layout: t.layout,
      })
      router.push(`/promoter/contracts/templates/${copy.id}`)
    }, "No se pudo duplicar la plantilla")

  function actionsFor(t: Blueprint): RowAction[] {
    return [
      { label: "Duplicar", onSelect: () => void duplicate(t) },
      {
        label: "Borrar",
        onSelect: () => {
          if (!window.confirm(`¿Borrar la plantilla «${t.name}»? Los contratos creados con ella no cambian.`)) return
          void run(t.id, async () => {
            await deleteBlueprint(t.id)
            setTemplates((prev) => prev?.filter((x) => x.id !== t.id) ?? null)
          }, "No se pudo borrar la plantilla")
        },
      },
    ]
  }

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/contracts/library" label="BIBLIOTECA" />
      <EditorialPageTitle
        eyebrow="Contratos"
        title="Plantillas"
        help={<HelpTip term="plantilla" />}
        description="Cláusulas en orden, plan de pagos y aspecto, listos para un contrato nuevo."
        action={<Link href="/promoter/contracts/templates/new" className={EDITORIAL_BTN_INVERSE}>+ Nueva plantilla</Link>}
      />

      {error && <EmptyBlock title="No se pudieron cargar las plantillas" />}
      {!error && !templates && <SkeletonBlock className="h-40" />}

      <ul className="space-y-3">
        {templates?.map((t) => (
          <li key={t.id} className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${EDITORIAL_CARD}`}>
            <div className="min-w-0">
              <p className="text-base font-black text-black">{t.name}</p>
              <p className="text-xs text-black/65">
                {TYPE_LABEL[t.type]} · {t.clauses.length} cláusula{t.clauses.length === 1 ? "" : "s"}
                {t.system && " · de serie, para usar o duplicar"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {t.system ? (
                <>
                  <Link href={`/promoter/contracts/templates/${t.id}`} className={EDITORIAL_BTN}>Ver</Link>
                  <button type="button" onClick={() => void duplicate(t)} disabled={busyId === t.id} className={EDITORIAL_BTN_INVERSE}>Duplicar</button>
                </>
              ) : (
                <>
                  <Link href={`/promoter/contracts/templates/${t.id}`} className={EDITORIAL_BTN_INVERSE}>Editar</Link>
                  <RowMenu label={t.name} actions={actionsFor(t)} busy={busyId === t.id} />
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </PromoterPage>
  )
}
