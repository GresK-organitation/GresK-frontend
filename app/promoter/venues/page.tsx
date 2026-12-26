"use client"

import { SectionTabs, DIRECTORY_TABS } from "@/components/promoter/section-tabs"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Building2, MapPin, Plus, Users, X, AlertTriangle } from "lucide-react"
import { getVenues } from "@/lib/api/venue"
import type { VenueResponse } from "@/lib/api/types/venue"
import { VenueSearchCreate } from "@/components/promoter/venue-search-create"
import { VenueVerificationBadge } from "@/components/promoter/venue-verification-badge"
import { useAuth } from "@/lib/auth-context"
import {
  EDITORIAL_CARD,
  editorialStatusBadge,
  EditorialPageTitle,
  EmptyBlock,
  PromoterPage,
  SkeletonBlock,
  editorialTabClass,
} from "@/components/ui/editorial"
import { loadFailed } from "@/lib/toast"

export default function VenuesPage() {
  const router = useRouter()
  const [venues, setVenues] = useState<VenueResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const { role } = useAuth()
  const isAdmin = role === "admin"
  const [onlyPending, setOnlyPending] = useState(false)

  useEffect(() => {
    getVenues()
      .then(setVenues)
      .catch(loadFailed("los recintos"))
      .finally(() => setLoading(false))
  }, [])

  const pendingCount = venues.filter((v) => v.verificationStatus === "PENDING_VERIFICATION").length
  const visible = isAdmin && onlyPending
    ? venues.filter((v) => v.verificationStatus === "PENDING_VERIFICATION")
    : venues

  return (
    <PromoterPage>
      <SectionTabs tabs={DIRECTORY_TABS} />
      <EditorialPageTitle eyebrow={isAdmin ? "Panel de administración" : "Panel de promotora"} title="Recintos" />
      <p className="-mt-4 mb-8 font-mono text-xs text-black/60 sm:-mt-6">
        {isAdmin
          ? "Catálogo de Gresk. Revisa los recintos propuestos y verifica su ficha técnica."
          : "Catálogo de salas mantenido por Gresk. Si la tuya no está, propónla y la revisaremos."}
      </p>

      <section className="mb-10">
        {showForm ? (
          <NewVenueForm
            onCancel={() => setShowForm(false)}
            onCreated={(v) => router.push(`/promoter/venues/${v.id}`)}
          />
        ) : (
          <button
            onClick={() => setShowForm(true)}
            className="group flex w-full flex-col items-start justify-between gap-6 border-2 border-dashed border-black bg-white p-6 text-left transition-colors hover:bg-black hover:text-white md:flex-row md:items-center md:p-8"
          >
            <div className="flex items-center gap-5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center border-2 border-current">
                <Plus className="h-6 w-6" />
              </div>
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] opacity-75">{"// Recintos"}</p>
                <h2 className="mt-1 font-sans text-2xl font-black uppercase tracking-tight md:text-3xl">
                  {isAdmin ? "Registrar nuevo recinto" : "Proponer un recinto"}
                </h2>
                <p className="mt-1 max-w-lg font-mono text-xs opacity-75">
                  {isAdmin
                    ? "Nombre y dirección para empezar — luego completas aforos, hora límite, licencia y carga/descarga en su ficha."
                    : "Nombre y dirección para empezar. Queda pendiente hasta que el equipo de Gresk verifique su ficha técnica."}
                </p>
              </div>
            </div>
            <span className="shrink-0 font-mono text-xs font-bold uppercase tracking-widest group-hover:text-[#c42e00]">
              {isAdmin ? "[ REGISTRAR -> ]" : "[ PROPONER -> ]"}
            </span>
          </button>
        )}
      </section>

      {isAdmin && !loading && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <button onClick={() => setOnlyPending(false)} className={editorialTabClass(!onlyPending)}>
            Todos · {venues.length}
          </button>
          <button onClick={() => setOnlyPending(true)} className={editorialTabClass(onlyPending)}>
            Por verificar · {pendingCount}
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SkeletonBlock className="h-40" />
          <SkeletonBlock className="h-40" />
          <SkeletonBlock className="h-40" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyBlock
          title={onlyPending ? "No hay recintos por verificar" : "Aún no hay recintos en el catálogo"}
          description={onlyPending ? "Todo el catálogo está revisado." : "Propón el primero para poder asignarlo a un show."}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((v) => (
            <VenueCard key={v.id} venue={v} />
          ))}
        </div>
      )}
    </PromoterPage>
  )
}

function VenueCard({ venue }: { venue: VenueResponse }) {
  const missing = [
    !venue.curfewPolicy && "Hora límite",
    !venue.evacuationPlan && "Plan de evacuación",
    venue.licenses.length === 0 && "Licencia",
    !venue.loadingDockSpec && "Carga/descarga",
  ].filter(Boolean) as string[]

  return (
    <Link
      href={`/promoter/venues/${venue.id}`}
      className={`block p-5 transition-colors hover:bg-[#F4F1EA] ${EDITORIAL_CARD}`}
    >
      <div className="flex h-12 w-12 items-center justify-center border border-black bg-[#F4F1EA]">
        <Building2 className="h-5 w-5 text-black" />
      </div>
      <div className="mt-3">
        <VenueVerificationBadge status={venue.verificationStatus} />
      </div>
      <h3 className="mt-3 font-sans text-xl font-black uppercase leading-tight tracking-tight text-black">{venue.name}</h3>
      <p className="mt-1 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-black/60">
        <MapPin className="h-3 w-3" />
        {venue.address.street}, {venue.address.city}
      </p>

      <div className="mt-4 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black">
        <Users className="h-3.5 w-3.5" />
        {venue.capacityConfigurations.length === 0
          ? "Sin aforos configurados"
          : `${venue.capacityConfigurations.length} aforo${venue.capacityConfigurations.length > 1 ? "s" : ""} · hasta ${Math.max(...venue.capacityConfigurations.map((c) => c.maxCapacity)).toLocaleString("es-ES")} pax`}
      </div>

      {missing.length > 0 && (
        <div className={`mt-3 flex items-center gap-1.5 ${editorialStatusBadge("warning")}`}>
          <AlertTriangle className="h-3 w-3" />
          Falta {missing.join(", ")}
        </div>
      )}
    </Link>
  )
}

function NewVenueForm({
  onCancel,
  onCreated,
}: {
  onCancel: () => void
  onCreated: (v: VenueResponse) => void
}) {
  return (
    <div className={`p-6 ${EDITORIAL_CARD}`}>
      <div className="flex items-center justify-between border-b border-black pb-3">
        <h2 className="font-sans text-xl font-black uppercase tracking-tight text-black">Registrar recinto</h2>
        <button
          onClick={onCancel}
          className="flex h-8 w-8 items-center justify-center border-2 border-black transition-colors hover:bg-black hover:text-white"
          aria-label="Cerrar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-5">
        <VenueSearchCreate onCancel={onCancel} onCreated={onCreated} />
      </div>
    </div>
  )
}
