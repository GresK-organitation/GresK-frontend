"use client"

import { useEffect, useMemo, useState } from "react"
import { Plus, Loader2, ChevronDown, ChevronUp, Phone, MessageCircle, Search } from "lucide-react"
import {
  searchSuppliers,
  createSupplier,
  addCatalogItem,
  getSupplierUsage,
  getSupplierUsageSummary,
  SUPPLIER_CATEGORY_LABELS,
  PRICING_UNIT_LABELS,
} from "@/lib/api/supplier"
import type {
  SupplierResponse,
  SupplierCategory,
  SupplierCatalogItem,
  SupplierUsageLine,
  SupplierUsageSummary,
  PricingUnit,
} from "@/lib/api/types/supplier"
import { SupplierQuoteRequest } from "@/components/promoter/supplier-quote-request"
import { errorMessage, toast } from "@/lib/toast"
import { SectionTabs, DIRECTORY_TABS } from "@/components/promoter/section-tabs"
import {
  EDITORIAL_BTN,
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
  editorialStatusBadge,
  editorialTabClass,
} from "@/components/ui/editorial"

const CATEGORIES = Object.keys(SUPPLIER_CATEGORY_LABELS) as SupplierCategory[]
const PRICING_UNITS = Object.keys(PRICING_UNIT_LABELS) as PricingUnit[]

const INPUT =
  "border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none placeholder:text-black/55 focus:bg-[#F4F1EA]"

function money(amount: number, currency: string | null) {
  return `${amount.toLocaleString("es-ES", { maximumFractionDigits: 2 })} ${currency ?? "EUR"}`
}

function normalize(s: string) {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
}

// ── Alta rápida ──────────────────────────────────────────────────────────────

function NewSupplierForm({ onCreated, onCancel }: { onCreated: (s: SupplierResponse) => void; onCancel: () => void }) {
  const [name, setName] = useState("")
  const [specialty, setSpecialty] = useState<SupplierCategory | "">("")
  const [more, setMore] = useState(false)
  const [contactName, setContactName] = useState("")
  const [contactEmail, setContactEmail] = useState("")
  const [contactPhone, setContactPhone] = useState("")
  const [serviceCity, setServiceCity] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCreate() {
    if (!name.trim()) return
    setSaving(true)
    setError(null)
    try {
      const created = await createSupplier({
        name: name.trim(),
        specialties: specialty ? [specialty] : [],
        contactName: contactName || null,
        contactEmail: contactEmail || null,
        contactPhone: contactPhone || null,
        serviceCity: serviceCity || null,
      })
      onCreated(created)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al crear el proveedor")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={`space-y-4 p-5 ${EDITORIAL_CARD}`}>
      <h3 className="font-sans text-lg font-black uppercase tracking-tight text-black">Nuevo proveedor</h3>
      <p className="-mt-2 font-mono text-[11px] text-black/65">Solo el nombre es obligatorio; el resto lo completas cuando lo tengas.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <input aria-label="Nombre" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre *" className={INPUT} autoFocus />
        <select aria-label="Categoría" value={specialty} onChange={(e) => setSpecialty(e.target.value as SupplierCategory | "")} className={INPUT}>
          <option value="">Categoría (opcional)</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{SUPPLIER_CATEGORY_LABELS[c]}</option>)}
        </select>
      </div>
      <button type="button" onClick={() => setMore((v) => !v)} className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 hover:text-[#c42e00]">
        {more ? "− Menos datos" : "+ Añadir contacto y ciudad"}
      </button>
      {more && (
        <div className="grid gap-3 sm:grid-cols-2">
          <input aria-label="Contacto" type="text" value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Contacto" className={INPUT} />
          <input aria-label="Ciudad" type="text" value={serviceCity} onChange={(e) => setServiceCity(e.target.value)} placeholder="Ciudad" className={INPUT} />
          <input aria-label="Email" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="Email" className={INPUT} />
          <input aria-label="Teléfono" type="text" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="Teléfono" className={INPUT} />
        </div>
      )}
      {error && <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">{error}</p>}
      <div className="flex gap-3">
        <button onClick={onCancel} className={EDITORIAL_BTN}>Cancelar</button>
        <button onClick={handleCreate} disabled={saving || !name.trim()} className={EDITORIAL_BTN_INVERSE}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Crear proveedor
        </button>
      </div>
    </div>
  )
}

// ── Alta de precio ───────────────────────────────────────────────────────────

function CatalogItemForm({ supplier, onAdded }: { supplier: SupplierResponse; onAdded: (s: SupplierResponse) => void }) {
  const [category, setCategory] = useState<SupplierCategory>(supplier.specialties[0] ?? "OTHER")
  const [itemName, setItemName] = useState("")
  const [price, setPrice] = useState("")
  const [currency, setCurrency] = useState("EUR")
  const [unit, setUnit] = useState<PricingUnit>("FLAT")
  const [leadTimeDays, setLeadTimeDays] = useState("")
  const [saving, setSaving] = useState(false)

  async function handleAdd() {
    const amount = parseFloat(price)
    if (!itemName.trim() || isNaN(amount)) return
    setSaving(true)
    try {
      const item = await addCatalogItem(supplier.id, {
        category,
        itemName,
        unitPriceAmount: amount,
        unitPriceCurrency: currency.trim().toUpperCase() || "EUR",
        pricingUnit: unit,
        leadTimeDays: leadTimeDays ? parseInt(leadTimeDays, 10) : null,
      })
      onAdded({ ...supplier, catalog: [...supplier.catalog, item] })
      setItemName("")
      setPrice("")
      setLeadTimeDays("")
    } catch (e) {
      toast.error(errorMessage(e, "No se pudo añadir el precio"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-2 border-2 border-dashed border-black/30 p-3">
      <div className="grid grid-cols-2 gap-2">
        <select aria-label="Categoría" value={category} onChange={(e) => setCategory(e.target.value as SupplierCategory)} className={`${INPUT} !text-xs font-bold uppercase tracking-widest`}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{SUPPLIER_CATEGORY_LABELS[c]}</option>)}
        </select>
        <select aria-label="Unidad de precio" value={unit} onChange={(e) => setUnit(e.target.value as PricingUnit)} className={`${INPUT} !text-xs font-bold uppercase tracking-widest`}>
          {PRICING_UNITS.map((u) => <option key={u} value={u}>{PRICING_UNIT_LABELS[u]}</option>)}
        </select>
      </div>
      <input aria-label="Nombre del ítem" type="text" value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="Nombre del ítem *" className={`w-full ${INPUT}`} />
      <div className="grid grid-cols-3 gap-2">
        <input aria-label="Precio" type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Precio *" className={INPUT} />
        <input aria-label="Divisa" type="text" value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="EUR" className={INPUT} />
        <input aria-label="Días de plazo" type="number" min={0} value={leadTimeDays} onChange={(e) => setLeadTimeDays(e.target.value)} placeholder="Días de plazo" className={INPUT} />
      </div>
      <button onClick={handleAdd} disabled={saving || !itemName.trim() || !price} className={EDITORIAL_BTN_INVERSE}>
        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
        Añadir precio
      </button>
    </div>
  )
}

// ── Tarjeta de proveedor ─────────────────────────────────────────────────────

function SupplierCard({
  supplier,
  usage,
  onUpdate,
}: {
  supplier: SupplierResponse
  usage: SupplierUsageSummary | undefined
  onUpdate: (s: SupplierResponse) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [history, setHistory] = useState<SupplierUsageLine[] | null>(null)

  async function toggle() {
    const next = !expanded
    setExpanded(next)
    if (next && history === null && usage) {
      try {
        setHistory(await getSupplierUsage(supplier.id))
      } catch {
        setHistory([])
      }
    }
  }

  const phoneDigits = supplier.contactPhone?.replace(/[^\d+]/g, "") ?? ""

  return (
    <div className={`p-5 ${EDITORIAL_CARD}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-sans text-lg font-black uppercase tracking-tight text-black">{supplier.name}</h3>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {supplier.specialties.map((s) => (
              <span key={s} className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                {SUPPLIER_CATEGORY_LABELS[s]}
              </span>
            ))}
            {usage ? (
              <span className={editorialStatusBadge("success")}>
                Usado en {usage.eventsCount} producci{usage.eventsCount === 1 ? "ón" : "ones"}
              </span>
            ) : (
              <span className={editorialStatusBadge("neutral")}>Sin usar</span>
            )}
          </div>
          <p className="mt-2 font-mono text-[11px] text-black/65">
            {[supplier.contactName, supplier.serviceCity, supplier.contactEmail].filter(Boolean).join(" · ") || "Sin datos de contacto"}
          </p>
          {usage && (
            <p className="mt-1 font-mono text-[11px] text-black/60">
              Último: {usage.lastEventTitle ?? "—"} · {usage.totals.map((t) => money(t.amount, t.currency)).join(" + ") || money(0, null)} presupuestados
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {phoneDigits && (
            <>
              <a href={`tel:${phoneDigits}`} aria-label="Llamar" className="flex h-8 w-8 items-center justify-center border border-black transition-colors hover:bg-black hover:text-white">
                <Phone className="h-3.5 w-3.5" />
              </a>
              <a href={`https://wa.me/${phoneDigits.replace(/^\+/, "")}`} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="flex h-8 w-8 items-center justify-center border border-black transition-colors hover:bg-black hover:text-white">
                <MessageCircle className="h-3.5 w-3.5" />
              </a>
            </>
          )}
          <SupplierQuoteRequest supplier={supplier} />
          <button
            onClick={toggle}
            className="flex shrink-0 items-center gap-1 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
          >
            {supplier.catalog.length} precios
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 space-y-4 border-t border-black pt-4">
          <div className="space-y-3">
            {supplier.catalog.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm">
                <div>
                  <span className="font-semibold text-black">{item.itemName}</span>
                  <span className="ml-2 font-mono text-[11px] text-black/65">{SUPPLIER_CATEGORY_LABELS[item.category]}</span>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-black">{money(item.unitPriceAmount, item.unitPriceCurrency)}</span>
                  <span className="ml-1 font-mono text-[11px] text-black/65">{PRICING_UNIT_LABELS[item.pricingUnit]}</span>
                </div>
              </div>
            ))}
          </div>

          {usage && (
            <div>
              <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">{"// Historial"}</p>
              {history === null ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ul className="space-y-1.5">
                  {history.map((h, i) => (
                    <li key={`${h.eventId}-${i}`} className="flex items-center justify-between gap-3 font-mono text-[11px] text-black">
                      <span className="min-w-0 truncate">
                        <span className="font-bold uppercase">{h.eventTitle}</span> · {h.description}
                        {h.quantity > 1 ? ` ×${h.quantity}` : ""}
                      </span>
                      <span className="shrink-0 text-black/60">
                        {h.eventDate ? new Date(h.eventDate).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                        {h.subtotal != null ? ` · ${money(h.subtotal, h.currency)}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <CatalogItemForm supplier={supplier} onAdded={onUpdate} />
        </div>
      )}
    </div>
  )
}

// ── Comparador de precios ────────────────────────────────────────────────────

interface PriceRow {
  supplier: SupplierResponse
  item: SupplierCatalogItem
}

function PriceComparison({ suppliers, category, city }: { suppliers: SupplierResponse[]; category: SupplierCategory | "all"; city: string }) {
  const [query, setQuery] = useState("")

  const groups = useMemo(() => {
    const q = normalize(query.trim())
    const rows: PriceRow[] = suppliers.flatMap((supplier) =>
      supplier.catalog
        .filter((item) => item.active !== false)
        .filter((item) => category === "all" || item.category === category)
        .filter((item) => !q || normalize(`${item.itemName} ${SUPPLIER_CATEGORY_LABELS[item.category]}`).includes(q))
        .map((item) => ({ supplier, item })),
    )
    // Solo se comparan precios con la misma unidad y moneda (un precio por día no es comparable con uno plano).
    const byKey = new Map<string, PriceRow[]>()
    for (const r of rows) {
      const key = `${r.item.pricingUnit}|${r.item.unitPriceCurrency}`
      byKey.set(key, [...(byKey.get(key) ?? []), r])
    }
    return [...byKey.entries()]
      .map(([key, list]) => ({
        key,
        unit: list[0].item.pricingUnit,
        currency: list[0].item.unitPriceCurrency,
        rows: [...list].sort((a, b) => a.item.unitPriceAmount - b.item.unitPriceAmount),
      }))
      .sort((a, b) => b.rows.length - a.rows.length)
  }, [suppliers, query, category])

  return (
    <div>
      <div className="mb-5 flex max-w-xl items-center gap-2 border border-black bg-white px-3 py-2">
        <Search className="h-4 w-4 shrink-0" />
        <input
          aria-label="¿qué necesitas? backline, pa, catering"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="¿QUÉ NECESITAS? BACKLINE, PA, CATERING…"
          className="w-full bg-transparent font-mono text-xs uppercase tracking-widest text-black outline-none placeholder:text-black/55"
        />
      </div>
      {city && <p className="mb-4 font-mono text-[11px] uppercase tracking-widest text-black/65">Filtrando por ciudad: {city}</p>}

      {groups.length === 0 ? (
        <EmptyBlock title="Sin precios que comparar" description="Prueba con otro término o añade precios al catálogo de tus proveedores." />
      ) : (
        <div className="space-y-8">
          {groups.map((g) => (
            <section key={g.key}>
              <h3 className="mb-3 border-b-2 border-black pb-2 font-sans text-lg font-black uppercase tracking-tight text-black">
                {PRICING_UNIT_LABELS[g.unit]} <span className="font-mono text-xs text-black/65">· {g.currency}</span>
              </h3>
              <div className="space-y-2">
                {g.rows.map((r, i) => (
                  <div key={r.item.id} className={`flex flex-wrap items-center justify-between gap-3 p-3 ${EDITORIAL_CARD}`}>
                    <div className="min-w-0">
                      <p className="font-sans text-sm font-black uppercase tracking-tight text-black">
                        {r.item.itemName}
                        {i === 0 && g.rows.length > 1 && <span className={`ml-2 ${editorialStatusBadge("success")}`}>Más barato</span>}
                      </p>
                      <p className="font-mono text-[11px] text-black/60">
                        {r.supplier.name}
                        {r.supplier.serviceCity ? ` · ${r.supplier.serviceCity}` : ""}
                        {r.item.leadTimeDays != null ? ` · plazo ${r.item.leadTimeDays} d` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-base font-black text-black">{money(r.item.unitPriceAmount, r.item.unitPriceCurrency)}</span>
                      <SupplierQuoteRequest supplier={r.supplier} itemName={r.item.itemName} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Página ────────────────────────────────────────────────────────────────────

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<SupplierResponse[]>([])
  const [usage, setUsage] = useState<Map<string, SupplierUsageSummary>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showNewForm, setShowNewForm] = useState(false)

  const [view, setView] = useState<"directory" | "compare">("directory")
  const [text, setText] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<SupplierCategory | "all">("all")
  const [cityFilter, setCityFilter] = useState("")

  useEffect(() => {
    async function load() {
      try {
        setSuppliers(await searchSuppliers())
      } catch {
        setError("No se pudieron cargar los proveedores")
      } finally {
        setLoading(false)
      }
      // El historial es un extra: si falla, el directorio sigue funcionando.
      getSupplierUsageSummary()
        .then((rows) => setUsage(new Map(rows.map((r) => [r.supplierId, r]))))
        .catch(() => {})
    }
    load()
  }, [])

  // Filtrado en cliente y en vivo: el directorio de una promotora es pequeño.
  const filtered = useMemo(() => {
    const q = normalize(text.trim())
    const city = normalize(cityFilter.trim())
    return suppliers.filter((s) => {
      if (categoryFilter !== "all" && !s.specialties.includes(categoryFilter) && !s.catalog.some((c) => c.category === categoryFilter)) return false
      if (city && !normalize(s.serviceCity ?? "").includes(city)) return false
      if (!q) return true
      const haystack = normalize([s.name, s.contactName, s.serviceCity, ...s.catalog.map((c) => c.itemName)].filter(Boolean).join(" "))
      return haystack.includes(q)
    })
  }, [suppliers, text, categoryFilter, cityFilter])

  function handleUpdate(updated: SupplierResponse) {
    setSuppliers((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
  }

  return (
    <PromoterPage>
      <SectionTabs tabs={DIRECTORY_TABS} />
      <EditorialPageTitle
        eyebrow="Panel de promotora"
        title="Proveedores"
        action={
          <button onClick={() => setShowNewForm((v) => !v)} className={EDITORIAL_BTN_INVERSE}>
            + Nuevo proveedor
          </button>
        }
      />
      <p className="-mt-4 mb-8 font-mono text-xs text-black/60 sm:-mt-6">
        Tu directorio de proveedores: encuentra, compara precios y pide presupuesto sin salir de aquí.
      </p>

      {showNewForm && (
        <div className="mb-6">
          <NewSupplierForm
            onCreated={(s) => { setSuppliers((prev) => [...prev, s]); setShowNewForm(false) }}
            onCancel={() => setShowNewForm(false)}
          />
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button onClick={() => setView("directory")} className={editorialTabClass(view === "directory")}>
          Directorio · {filtered.length}
        </button>
        <button onClick={() => setView("compare")} className={editorialTabClass(view === "compare")}>
          Comparar precios
        </button>
      </div>

      <div className="mb-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {view === "directory" && (
            <div className="flex min-w-[14rem] flex-1 items-center gap-2 border border-black bg-white px-3 py-2">
              <Search className="h-4 w-4 shrink-0" />
              <input
                aria-label="Buscar por nombre, contacto o servicio"
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="BUSCAR POR NOMBRE, CONTACTO O SERVICIO…"
                className="w-full bg-transparent font-mono text-xs uppercase tracking-widest text-black outline-none placeholder:text-black/55"
              />
            </div>
          )}
          <input
            aria-label="Ciudad"
            type="text"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            placeholder="CIUDAD"
            className="border border-black bg-white px-3 py-2 font-mono text-xs uppercase tracking-widest text-black outline-none placeholder:text-black/55 focus:bg-[#F4F1EA]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setCategoryFilter("all")} className={editorialTabClass(categoryFilter === "all")}>Todas</button>
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => setCategoryFilter(c)} className={editorialTabClass(categoryFilter === c)}>
              {SUPPLIER_CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="space-y-4">
          <SkeletonBlock className="h-24" />
          <SkeletonBlock className="h-24" />
        </div>
      )}

      {error && <EmptyBlock title={error} />}

      {!loading && !error && view === "directory" && (
        filtered.length === 0 ? (
          <EmptyBlock
            title={suppliers.length === 0 ? "Sin proveedores" : "Ningún proveedor coincide"}
            description={suppliers.length === 0 ? "Añade tu primer proveedor local" : "Prueba a quitar algún filtro."}
          />
        ) : (
          <div className="space-y-4">
            {filtered.map((s) => (
              <SupplierCard key={s.id} supplier={s} usage={usage.get(s.id)} onUpdate={handleUpdate} />
            ))}
          </div>
        )
      )}

      {!loading && !error && view === "compare" && (
        <PriceComparison
          suppliers={suppliers.filter((s) => !cityFilter.trim() || normalize(s.serviceCity ?? "").includes(normalize(cityFilter.trim())))}
          category={categoryFilter}
          city={cityFilter.trim()}
        />
      )}
    </PromoterPage>
  )
}
