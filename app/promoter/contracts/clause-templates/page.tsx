"use client"

import { HelpTip } from "@/components/ui/help-tip"
import { errorMessage, toast } from "@/lib/toast"
import {
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialBackLink,
  EditorialPageTitle,
  PromoterPage,
} from "@/components/ui/editorial"
import { useEffect, useMemo, useState } from "react"
import { Loader2, AlertCircle, Pencil, Trash2, BookText } from "lucide-react"
import { getClauseTemplates, deleteClauseTemplate } from "@/lib/api/contract"
import type { ClauseTemplate, ClauseCategory, ContractType } from "@/lib/api/types/contract"
import { ClauseTemplateModal } from "@/components/promoter/clause-template-modal"

const CATEGORY_LABEL: Record<ClauseCategory, string> = {
  FORCE_MAJEURE: "Fuerza mayor",
  CANCELLATION: "Cancelación",
  EXCLUSIVITY_TERRITORIAL: "Exclusividad territorial",
  RIDER_ANNEX: "Anexo de rider",
  PAYMENT: "Pago",
  CONFIDENTIALITY: "Confidencialidad",
  CUSTOM: "Personalizada",
}

const TYPE_LABEL: Record<ContractType, string> = {
  PERFORMANCE: "Actuación",
  REPRESENTATION: "Representación",
  TICKETING: "Venta de entradas",
  PRIVATE_FESTIVAL: "Festival privado",
}

export default function ClauseTemplatesPage() {
  const [templates, setTemplates] = useState<ClauseTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [typeFilter, setTypeFilter] = useState<"all" | ContractType>("all")
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<ClauseTemplate | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    load()
  }, [])

  async function load() {
    try {
      setLoading(true)
      setTemplates(await getClauseTemplates())
    } catch {
      setError("No se pudieron cargar las cláusulas")
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id)
    try {
      await deleteClauseTemplate(id)
      setTemplates((prev) => prev.filter((t) => t.id !== id))
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo eliminar la cláusula"))
    } finally {
      setDeletingId(null)
    }
  }

  const filtered = useMemo(() => {
    return templates.filter((t) => typeFilter === "all" || t.applicableTypes.includes(typeFilter))
  }, [templates, typeFilter])

  return (
    <PromoterPage>
        <EditorialBackLink href="/promoter/contracts/library" label="BIBLIOTECA" />
        <EditorialPageTitle
          eyebrow="Panel de promotora"
          title="Cláusulas"
          help={<HelpTip term="clausula" />}
          description="Párrafos reutilizables para tus contratos. Las marcadas como «Sistema» vienen de serie y no se editan."
          action={
            <button
              onClick={() => { setEditing(null); setModalOpen(true) }}
              className={EDITORIAL_BTN_INVERSE}
            >
              + Nueva cláusula
            </button>
          }
        />

        <div className="mb-6 flex flex-wrap gap-2">
          {(["all", ...Object.keys(TYPE_LABEL)] as ("all" | ContractType)[]).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-4 py-1.5 text-xs font-bold transition-colors ${
                typeFilter === t
                  ? "bg-black text-white"
                  : "border border-black/30 bg-white text-black hover:border-black"
              }`}
            >
              {t === "all" ? "Todos" : TYPE_LABEL[t]}
            </button>
          ))}
        </div>

        {loading && (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-black/60" />
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 border border-black bg-white p-6 font-mono text-xs uppercase tracking-widest text-black/60">
            <AlertCircle className="h-5 w-5 shrink-0" />
            {error}
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center border-2 border-dashed border-black py-20">
            <BookText className="mb-4 h-10 w-10 text-black/55" />
            <p className="font-black text-black">Sin cláusulas</p>
            <p className="mt-1 font-mono text-xs uppercase tracking-widest text-black/65">Crea la primera con «+ Nueva cláusula» o prueba con otro tipo.</p>
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <div className="space-y-3">
            {filtered.map((t) => (
              <div key={t.id} className={`p-5 ${EDITORIAL_CARD}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                        {CATEGORY_LABEL[t.category]}
                      </span>
                      {t.systemDefault && (
                        <span className="bg-black px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                          Sistema
                        </span>
                      )}
                      {!t.active && (
                        <span className="border border-black/30 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-black/65">
                          Inactiva
                        </span>
                      )}
                    </div>
                    <h3 className="font-sans text-base font-black uppercase tracking-tight text-black">{t.title}</h3>
                    <p className="mt-1 line-clamp-2 font-mono text-xs uppercase tracking-widest text-black/60">{t.contentTemplate}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {t.applicableTypes.map((at) => (
                        <span key={at} className="border border-black/15 bg-[#F4F1EA] px-2 py-0.5 text-[11px] font-semibold text-black/60">
                          {TYPE_LABEL[at]}
                        </span>
                      ))}
                    </div>
                  </div>

                  {!t.systemDefault && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        aria-label={`Editar ${t.title}`}
                        onClick={() => { setEditing(t); setModalOpen(true) }}
                        title="Editar"
                        className="border-2 border-black p-2 transition-colors hover:bg-black hover:text-white"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        aria-label={`Eliminar ${t.title}`}
                        onClick={() => { if (window.confirm(`¿Eliminar la cláusula «${t.title}»? Los contratos que ya la tienen no cambian.`)) void handleDelete(t.id) }}
                        disabled={deletingId === t.id}
                        title="Eliminar"
                        className="border-2 border-black p-2 transition-colors hover:bg-black hover:text-white disabled:opacity-40"
                      >
                        {deletingId === t.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

      {modalOpen && (
        <ClauseTemplateModal
          template={editing}
          onClose={() => setModalOpen(false)}
          onSaved={() => { setModalOpen(false); load() }}
        />
      )}
    </PromoterPage>
  )
}
