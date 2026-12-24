"use client"

import { useState, useEffect, useCallback, type FormEvent } from "react"
import { Navbar } from "@/components/navigation/navbar"
import { listPromoters, approvePromoter, listUsers, suspendUser, activateUser } from "@/lib/api/account"
import type { AdminAccount } from "@/lib/api/types/account"
import {
  listFeedSources,
  createFeedSource,
  approveFeedSource,
  rejectFeedSource,
  getChronicles,
  hideChronicle,
} from "@/lib/api/trends"
import type { FeedSource, Chronicle } from "@/lib/api/types/trends"
import { revokeStamp } from "@/lib/api/passport"
import { totalPages, allPages } from "@/lib/api/page"
import { JournalReports } from "@/components/admin/journal-reports"
import { inviteTastemaker, revokeTastemaker, listTastemakers, TASTEMAKER_TYPE_LABELS } from "@/lib/api/tastemaker"
import type { TastemakerResponse, TastemakerType, TastemakerStatus } from "@/lib/api/types/tastemaker"

// ── Constantes ───────────────────────────────────────────────────────────────

const CITIES = [
  "Barcelona", "Madrid", "Valencia", "Sevilla", "Bilbao",
  "Zaragoza", "Málaga", "Murcia", "Palma", "Las Palmas",
]

// ── Helpers ──────────────────────────────────────────────────────────────────

function statusBadge(status: string) {
  const classes: Record<string, string> = {
    PENDING:   "bg-gray-100 text-gray-600",
    ACTIVE:    "bg-black text-white",
    SUSPENDED: "bg-gray-300 text-gray-800",
    DELETED:   "bg-gray-100 text-gray-500 line-through",
  }
  const labels: Record<string, string> = {
    PENDING:   "Pendiente",
    ACTIVE:    "Activa",
    SUSPENDED: "Suspendida",
    DELETED:   "Eliminada",
  }
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${classes[status] ?? "bg-gray-100 text-gray-500"}`}>
      {labels[status] ?? status}
    </span>
  )
}

function tastemakerStatusBadge(status: string) {
  const classes: Record<string, string> = {
    VERIFIED: "bg-black text-white",
    REVOKED:  "bg-gray-100 text-gray-500 line-through",
  }
  const labels: Record<string, string> = {
    VERIFIED: "Verificado",
    REVOKED:  "Revocado",
  }
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${classes[status] ?? "bg-gray-100 text-gray-500"}`}>
      {labels[status] ?? status}
    </span>
  )
}

const TASTEMAKER_TYPES: TastemakerType[] = ["PROMOTER", "LABEL", "JOURNALIST", "LOCAL_ARTIST", "MEDIA_OUTLET"]

function feedSourceStatusBadge(status: string) {
  const classes: Record<string, string> = {
    PENDING_APPROVAL: "bg-gray-100 text-gray-600",
    APPROVED:         "bg-black text-white",
    REJECTED:         "bg-gray-100 text-gray-500 line-through",
  }
  const labels: Record<string, string> = {
    PENDING_APPROVAL: "Pendiente",
    APPROVED:         "Aprobado",
    REJECTED:         "Rechazado",
  }
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${classes[status] ?? "bg-gray-100 text-gray-500"}`}>
      {labels[status] ?? status}
    </span>
  )
}

function Pager({ page, pages, disabled, onChange }: {
  page: number
  pages: number
  disabled: boolean
  onChange: (page: number) => void
}) {
  if (pages <= 1) return null
  const button = "rounded-full border border-gray-300 px-4 py-1.5 text-xs font-bold text-gray-700 hover:border-black hover:text-black disabled:opacity-50 transition-all"
  return (
    <nav aria-label="Páginas" className="mt-4 flex items-center justify-end gap-3">
      <button className={button} disabled={disabled || page === 0} onClick={() => onChange(page - 1)}>Anterior</button>
      <span className="text-xs font-medium text-gray-500">Página {page + 1} de {pages}</span>
      <button className={button} disabled={disabled || page + 1 >= pages} onClick={() => onChange(page + 1)}>Siguiente</button>
    </nav>
  )
}

const STATUS_OPTIONS = ["", "PENDING", "ACTIVE", "SUSPENDED"]

// ── Page ─────────────────────────────────────────────────────────────────────

export default function AdminDashboardPage() {
  const [tab, setTab] = useState<"promoters" | "users" | "medios" | "sellos" | "creadores" | "reportes">("promoters")

  // ── Promoters state ───────────────────────────────────────────────────────
  const [promoters, setPromoters]           = useState<AdminAccount[]>([])
  const [promoPage, setPromoPage] = useState(0)
  const [promoPages, setPromoPages] = useState(1)
  const [promoStatus, setPromoStatus]       = useState("")
  const [promoCity, setPromoCity]           = useState("")
  const [promoLoading, setPromoLoading]     = useState(false)
  const [promoError, setPromoError]         = useState<string | null>(null)
  const [approvingId, setApprovingId]       = useState<string | null>(null)

  // ── Users state ───────────────────────────────────────────────────────────
  const [users, setUsers]                   = useState<AdminAccount[]>([])
  const [userPage, setUserPage] = useState(0)
  const [userPages, setUserPages] = useState(1)
  const [userStatus, setUserStatus]         = useState("")
  const [userCity, setUserCity]             = useState("")
  const [usersLoading, setUsersLoading]     = useState(false)
  const [usersError, setUsersError]         = useState<string | null>(null)
  const [actionUserId, setActionUserId]     = useState<string | null>(null)

  // ── Medios (Tendencias) state ─────────────────────────────────────────────
  const [feedSources, setFeedSources]       = useState<FeedSource[]>([])
  const [feedLoading, setFeedLoading]       = useState(false)
  const [feedError, setFeedError]           = useState<string | null>(null)
  const [reviewingSourceId, setReviewingSourceId] = useState<string | null>(null)
  const [newSourceName, setNewSourceName]   = useState("")
  const [newSourceFeedUrl, setNewSourceFeedUrl] = useState("")
  const [newSourceUrl, setNewSourceUrl]     = useState("")
  const [creatingSource, setCreatingSource] = useState(false)
  const [createError, setCreateError]       = useState<string | null>(null)
  const [chronicles, setChronicles]         = useState<Chronicle[]>([])
  const [hidingId, setHidingId]             = useState<string | null>(null)

  // ── Creadores (Tastemakers) state ─────────────────────────────────────────
  const [tastemakers, setTastemakers]       = useState<TastemakerResponse[]>([])
  const [tastemakerStatusFilter, setTastemakerStatusFilter] = useState<TastemakerStatus | "">("")
  const [tastemakersLoading, setTastemakersLoading] = useState(false)
  const [tastemakersError, setTastemakersError]     = useState<string | null>(null)
  const [revokingTastemakerId, setRevokingTastemakerId] = useState<string | null>(null)
  const [inviteAccountId, setInviteAccountId] = useState("")
  const [inviteType, setInviteType]         = useState<TastemakerType>("PROMOTER")
  const [inviteDisplayName, setInviteDisplayName] = useState("")
  const [inviteBio, setInviteBio]           = useState("")
  const [inviting, setInviting]             = useState(false)
  const [inviteError, setInviteError]       = useState<string | null>(null)

  // ── Sellos (Pasaporte Digital) state ──────────────────────────────────────
  const [stampId, setStampId]               = useState("")
  const [reasonCode, setReasonCode]         = useState("FRAUD")
  const [revokeDetail, setRevokeDetail]     = useState("")
  const [revoking, setRevoking]             = useState(false)
  const [revokeError, setRevokeError]       = useState<string | null>(null)
  const [revokeSuccess, setRevokeSuccess]   = useState(false)

  // ── Fetch promoters ───────────────────────────────────────────────────────
  const fetchPromoters = useCallback(async () => {
    setPromoLoading(true)
    setPromoError(null)
    try {
      const data = await listPromoters({ status: promoStatus, city: promoCity, page: promoPage })
      const pages = totalPages(data)
      setPromoters(data.content)
      setPromoPages(pages)
      // La última página puede quedarse vacía al aprobar o suspender con un filtro de estado
      if (promoPage >= pages) setPromoPage(pages - 1)
    } catch {
      setPromoError("Error al cargar promotoras")
    } finally {
      setPromoLoading(false)
    }
  }, [promoStatus, promoCity, promoPage])

  useEffect(() => {
    if (tab === "promoters") fetchPromoters()
  }, [tab, fetchPromoters])

  // ── Fetch users ───────────────────────────────────────────────────────────
  const fetchUsers = useCallback(async () => {
    setUsersLoading(true)
    setUsersError(null)
    try {
      const data = await listUsers({ status: userStatus, city: userCity, page: userPage })
      const pages = totalPages(data)
      setUsers(data.content)
      setUserPages(pages)
      // La última página puede quedarse vacía al aprobar o suspender con un filtro de estado
      if (userPage >= pages) setUserPage(pages - 1)
    } catch {
      setUsersError("Error al cargar usuarios")
    } finally {
      setUsersLoading(false)
    }
  }, [userStatus, userCity, userPage])

  useEffect(() => {
    if (tab === "users") fetchUsers()
  }, [tab, fetchUsers])

  // ── Fetch medios ──────────────────────────────────────────────────────────
  const fetchFeedSources = useCallback(async () => {
    setFeedLoading(true)
    setFeedError(null)
    try {
      const [sources, chroniclesRes] = await Promise.all([
        listFeedSources(),
        getChronicles({ page: 0, size: 50 }),
      ])
      setFeedSources(sources)
      setChronicles(chroniclesRes.content)
    } catch {
      setFeedError("Error al cargar los medios")
    } finally {
      setFeedLoading(false)
    }
  }, [])

  useEffect(() => {
    if (tab === "medios") fetchFeedSources()
  }, [tab, fetchFeedSources])

  // ── Fetch creadores (tastemakers) ────────────────────────────────────────
  const fetchTastemakers = useCallback(async () => {
    setTastemakersLoading(true)
    setTastemakersError(null)
    try {
      const data = await allPages((page, size) =>
        listTastemakers({ status: tastemakerStatusFilter || undefined, page, size }))
      setTastemakers(data)
    } catch {
      setTastemakersError("Error al cargar los creadores")
    } finally {
      setTastemakersLoading(false)
    }
  }, [tastemakerStatusFilter])

  useEffect(() => {
    if (tab === "creadores") fetchTastemakers()
  }, [tab, fetchTastemakers])

  // ── Actions ───────────────────────────────────────────────────────────────
  async function handleApprove(id: string) {
    setApprovingId(id)
    try {
      await approvePromoter(id)
      await fetchPromoters()
    } catch {
      alert("Error al aprobar promotora")
    } finally {
      setApprovingId(null)
    }
  }

  async function handleSuspend(id: string) {
    setActionUserId(id)
    try {
      await suspendUser(id)
      await fetchUsers()
    } catch {
      alert("Error al suspender usuario")
    } finally {
      setActionUserId(null)
    }
  }

  async function handleActivate(id: string) {
    setActionUserId(id)
    try {
      await activateUser(id)
      await fetchUsers()
    } catch {
      alert("Error al activar usuario")
    } finally {
      setActionUserId(null)
    }
  }

  async function handleInviteTastemaker(e: FormEvent) {
    e.preventDefault()
    if (!inviteAccountId.trim() || !inviteDisplayName.trim()) return
    setInviting(true)
    setInviteError(null)
    try {
      await inviteTastemaker({
        accountId: inviteAccountId.trim(),
        type: inviteType,
        displayName: inviteDisplayName.trim(),
        bio: inviteBio.trim() || undefined,
      })
      setInviteAccountId("")
      setInviteDisplayName("")
      setInviteBio("")
      await fetchTastemakers()
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : "Error al invitar al creador (¿cuenta ya invitada?)")
    } finally {
      setInviting(false)
    }
  }

  async function handleRevokeTastemaker(id: string) {
    if (!confirm("¿Revocar el acceso de creador de esta cuenta? Dejará de poder publicar recomendaciones.")) return
    setRevokingTastemakerId(id)
    try {
      await revokeTastemaker(id)
      await fetchTastemakers()
    } catch {
      alert("Error al revocar el acceso del creador")
    } finally {
      setRevokingTastemakerId(null)
    }
  }

  async function handleRevokeStamp(e: FormEvent) {
    e.preventDefault()
    if (!stampId.trim()) return
    setRevoking(true)
    setRevokeError(null)
    setRevokeSuccess(false)
    try {
      await revokeStamp(stampId.trim(), { reasonCode, detail: revokeDetail.trim() || undefined })
      setRevokeSuccess(true)
      setStampId("")
      setRevokeDetail("")
    } catch (e) {
      setRevokeError(e instanceof Error ? e.message : "Error al revocar el sello")
    } finally {
      setRevoking(false)
    }
  }

  async function handleCreateSource(e: FormEvent) {
    e.preventDefault()
    setCreatingSource(true)
    setCreateError(null)
    try {
      await createFeedSource({
        name: newSourceName,
        feedUrl: newSourceFeedUrl,
        sourceUrl: newSourceUrl || undefined,
      })
      setNewSourceName("")
      setNewSourceFeedUrl("")
      setNewSourceUrl("")
      await fetchFeedSources()
    } catch {
      setCreateError("Error al añadir el medio (¿ya existe?)")
    } finally {
      setCreatingSource(false)
    }
  }

  async function handleApproveSource(id: string) {
    setReviewingSourceId(id)
    try {
      await approveFeedSource(id)
      await fetchFeedSources()
    } catch {
      alert("Error al aprobar el medio")
    } finally {
      setReviewingSourceId(null)
    }
  }

  async function handleRejectSource(id: string) {
    setReviewingSourceId(id)
    try {
      await rejectFeedSource(id)
      await fetchFeedSources()
    } catch {
      alert("Error al rechazar el medio")
    } finally {
      setReviewingSourceId(null)
    }
  }

  async function handleHideChronicle(id: string) {
    setHidingId(id)
    try {
      await hideChronicle(id)
      setChronicles((prev) => prev.filter((c) => c.id !== id))
    } catch {
      alert("Error al ocultar la crónica")
    } finally {
      setHidingId(null)
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 md:px-8 pt-24 pb-16">

        {/* Header */}
        <div className="mb-8">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Panel de control</p>
          <h1 className="text-3xl font-black mt-1">Admin</h1>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-8 rounded-full border border-gray-200 bg-gray-50 p-1 w-fit">
          <button
            onClick={() => setTab("promoters")}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${
              tab === "promoters" ? "bg-black text-white" : "text-gray-500 hover:text-black"
            }`}
          >
            Promotoras
          </button>
          <button
            onClick={() => setTab("users")}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${
              tab === "users" ? "bg-black text-white" : "text-gray-500 hover:text-black"
            }`}
          >
            Usuarios
          </button>
          <button
            onClick={() => setTab("medios")}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${
              tab === "medios" ? "bg-black text-white" : "text-gray-500 hover:text-black"
            }`}
          >
            Medios
          </button>
          <button
            onClick={() => setTab("sellos")}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${
              tab === "sellos" ? "bg-black text-white" : "text-gray-500 hover:text-black"
            }`}
          >
            Sellos
          </button>
          <button
            onClick={() => setTab("creadores")}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${
              tab === "creadores" ? "bg-black text-white" : "text-gray-500 hover:text-black"
            }`}
          >
            Creadores
          </button>
          <button
            onClick={() => setTab("reportes")}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${
              tab === "reportes" ? "bg-black text-white" : "text-gray-500 hover:text-black"
            }`}
          >
            Reportes
          </button>
        </div>

        {/* ── TAB PROMOTERS ─────────────────────────────────────────────────── */}
        {tab === "promoters" && (
          <section>
            {/* Filters */}
            <div className="flex flex-wrap gap-3 mb-6">
              <select
                aria-label="Estado"
                value={promoStatus}
                onChange={e => { setPromoStatus(e.target.value); setPromoPage(0) }}
                className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
              >
                <option value="">Todos los estados</option>
                {STATUS_OPTIONS.filter(Boolean).map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                aria-label="Ciudad"
                value={promoCity}
                onChange={e => { setPromoCity(e.target.value); setPromoPage(0) }}
                className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
              >
                <option value="">Todas las ciudades</option>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {promoLoading && (
              <p className="text-sm text-gray-500">Cargando…</p>
            )}
            {promoError && (
              <p className="text-sm text-red-500">{promoError}</p>
            )}

            {!promoLoading && !promoError && promoters.length === 0 && (
              <p className="text-sm text-gray-500">Sin resultados</p>
            )}

            {!promoLoading && promoters.length > 0 && (
              <div className="rounded-3xl border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50">
                      <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Nombre</th>
                      <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500 hidden md:table-cell">Email</th>
                      <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500 hidden md:table-cell">Ciudad</th>
                      <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Estado</th>
                      <th className="px-5 py-3 text-right font-bold text-xs uppercase tracking-widest text-gray-500">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {promoters.map((p, i) => (
                      <tr
                        key={p.id}
                        className={`${i % 2 === 0 ? "bg-white" : "bg-gray-50/50"} border-b border-gray-100 last:border-0`}
                      >
                        <td className="px-5 py-4 font-semibold">{p.name}</td>
                        <td className="px-5 py-4 text-gray-500 hidden md:table-cell">{p.email}</td>
                        <td className="px-5 py-4 text-gray-500 hidden md:table-cell">{p.city}</td>
                        <td className="px-5 py-4">{statusBadge(p.status)}</td>
                        <td className="px-5 py-4 text-right">
                          {p.status === "PENDING" && (
                            <button
                              disabled={approvingId === p.id}
                              onClick={() => handleApprove(p.id)}
                              className="rounded-full bg-black px-4 py-1.5 text-xs font-bold text-white hover:bg-gray-800 disabled:opacity-50 transition-opacity"
                            >
                              {approvingId === p.id ? "Aprobando…" : "Aprobar"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pager page={promoPage} pages={promoPages} disabled={promoLoading} onChange={setPromoPage} />
          </section>
        )}

        {/* ── TAB USERS ──────────────────────────────────────────────────────── */}
        {tab === "users" && (
          <section>
            {/* Filters */}
            <div className="flex flex-wrap gap-3 mb-6">
              <select
                aria-label="Estado"
                value={userStatus}
                onChange={e => { setUserStatus(e.target.value); setUserPage(0) }}
                className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
              >
                <option value="">Todos los estados</option>
                {STATUS_OPTIONS.filter(Boolean).map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                aria-label="Ciudad"
                value={userCity}
                onChange={e => { setUserCity(e.target.value); setUserPage(0) }}
                className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
              >
                <option value="">Todas las ciudades</option>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {usersLoading && (
              <p className="text-sm text-gray-500">Cargando…</p>
            )}
            {usersError && (
              <p className="text-sm text-red-500">{usersError}</p>
            )}

            {!usersLoading && !usersError && users.length === 0 && (
              <p className="text-sm text-gray-500">Sin resultados</p>
            )}

            {!usersLoading && users.length > 0 && (
              <div className="rounded-3xl border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50">
                      <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Nombre</th>
                      <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500 hidden md:table-cell">Email</th>
                      <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500 hidden md:table-cell">Ciudad</th>
                      <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Estado</th>
                      <th className="px-5 py-3 text-right font-bold text-xs uppercase tracking-widest text-gray-500">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u, i) => (
                      <tr
                        key={u.id}
                        className={`${i % 2 === 0 ? "bg-white" : "bg-gray-50/50"} border-b border-gray-100 last:border-0`}
                      >
                        <td className="px-5 py-4 font-semibold">{u.name}</td>
                        <td className="px-5 py-4 text-gray-500 hidden md:table-cell">{u.email}</td>
                        <td className="px-5 py-4 text-gray-500 hidden md:table-cell">{u.city}</td>
                        <td className="px-5 py-4">{statusBadge(u.status)}</td>
                        <td className="px-5 py-4 text-right flex justify-end gap-2">
                          {u.status !== "SUSPENDED" && u.status !== "DELETED" && (
                            <button
                              disabled={actionUserId === u.id}
                              onClick={() => handleSuspend(u.id)}
                              className="rounded-full border border-gray-300 px-4 py-1.5 text-xs font-bold text-gray-700 hover:border-black hover:text-black disabled:opacity-50 transition-all"
                            >
                              {actionUserId === u.id ? "…" : "Suspender"}
                            </button>
                          )}
                          {u.status === "SUSPENDED" && (
                            <button
                              disabled={actionUserId === u.id}
                              onClick={() => handleActivate(u.id)}
                              className="rounded-full bg-black px-4 py-1.5 text-xs font-bold text-white hover:bg-gray-800 disabled:opacity-50 transition-opacity"
                            >
                              {actionUserId === u.id ? "…" : "Activar"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pager page={userPage} pages={userPages} disabled={usersLoading} onChange={setUserPage} />
          </section>
        )}

        {/* ── TAB MEDIOS ─────────────────────────────────────────────────────── */}
        {tab === "medios" && (
          <section>
            {/* Nueva fuente */}
            <form
              onSubmit={handleCreateSource}
              className="mb-8 flex flex-wrap items-end gap-3 rounded-3xl border border-gray-200 bg-gray-50 p-4"
            >
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Nombre</span>
                <input
                  type="text"
                  required
                  value={newSourceName}
                  onChange={e => setNewSourceName(e.target.value)}
                  placeholder="Mondo Sonoro"
                  className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Dirección RSS</span>
                <input
                  type="url"
                  required
                  value={newSourceFeedUrl}
                  onChange={e => setNewSourceFeedUrl(e.target.value)}
                  placeholder="https://medio.example/feed/"
                  className="w-64 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Web (opcional)</span>
                <input
                  type="url"
                  value={newSourceUrl}
                  onChange={e => setNewSourceUrl(e.target.value)}
                  placeholder="https://medio.example"
                  className="w-56 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
                />
              </label>
              <button
                type="submit"
                disabled={creatingSource}
                className="rounded-full bg-black px-5 py-2 text-sm font-bold text-white hover:bg-gray-800 disabled:opacity-50 transition-opacity"
              >
                {creatingSource ? "Añadiendo…" : "Añadir fuente"}
              </button>
              {createError && <p className="w-full text-xs font-semibold text-red-500">{createError}</p>}
            </form>

            {feedLoading && (
              <p className="text-sm text-gray-500">Cargando…</p>
            )}
            {feedError && (
              <p className="text-sm text-red-500">{feedError}</p>
            )}

            {!feedLoading && !feedError && (
              <>
                <div className="rounded-3xl border border-gray-200 overflow-hidden mb-8">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50">
                        <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Nombre</th>
                        <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500 hidden md:table-cell">Dirección RSS</th>
                        <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Estado</th>
                        <th className="px-5 py-3 text-right font-bold text-xs uppercase tracking-widest text-gray-500">Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {feedSources.map((s, i) => (
                        <tr
                          key={s.id}
                          className={`${i % 2 === 0 ? "bg-white" : "bg-gray-50/50"} border-b border-gray-100 last:border-0`}
                        >
                          <td className="px-5 py-4 font-semibold">{s.name}</td>
                          <td className="px-5 py-4 text-gray-500 hidden md:table-cell truncate max-w-xs">{s.feedUrl}</td>
                          <td className="px-5 py-4">{feedSourceStatusBadge(s.status)}</td>
                          <td className="px-5 py-4 text-right flex justify-end gap-2">
                            {s.status === "PENDING_APPROVAL" && (
                              <>
                                <button
                                  disabled={reviewingSourceId === s.id}
                                  onClick={() => handleRejectSource(s.id)}
                                  className="rounded-full border border-gray-300 px-4 py-1.5 text-xs font-bold text-gray-700 hover:border-black hover:text-black disabled:opacity-50 transition-all"
                                >
                                  {reviewingSourceId === s.id ? "…" : "Rechazar"}
                                </button>
                                <button
                                  disabled={reviewingSourceId === s.id}
                                  onClick={() => handleApproveSource(s.id)}
                                  className="rounded-full bg-black px-4 py-1.5 text-xs font-bold text-white hover:bg-gray-800 disabled:opacity-50 transition-opacity"
                                >
                                  {reviewingSourceId === s.id ? "…" : "Aprobar"}
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                      {feedSources.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-5 py-8 text-center text-sm text-gray-500">Sin medios registrados</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Crónicas visibles — ocultar puntualmente */}
                <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-gray-500">Crónicas publicadas</p>
                <div className="rounded-3xl border border-gray-200 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50">
                        <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Título</th>
                        <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500 hidden md:table-cell">Fuente</th>
                        <th className="px-5 py-3 text-right font-bold text-xs uppercase tracking-widest text-gray-500">Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {chronicles.map((c, i) => (
                        <tr
                          key={c.id}
                          className={`${i % 2 === 0 ? "bg-white" : "bg-gray-50/50"} border-b border-gray-100 last:border-0`}
                        >
                          <td className="px-5 py-4 font-semibold truncate max-w-md">{c.title}</td>
                          <td className="px-5 py-4 text-gray-500 hidden md:table-cell">{c.sourceName}</td>
                          <td className="px-5 py-4 text-right">
                            <button
                              disabled={hidingId === c.id}
                              onClick={() => handleHideChronicle(c.id)}
                              className="rounded-full border border-gray-300 px-4 py-1.5 text-xs font-bold text-gray-700 hover:border-black hover:text-black disabled:opacity-50 transition-all"
                            >
                              {hidingId === c.id ? "…" : "Ocultar"}
                            </button>
                          </td>
                        </tr>
                      ))}
                      {chronicles.length === 0 && (
                        <tr>
                          <td colSpan={3} className="px-5 py-8 text-center text-sm text-gray-500">Sin crónicas publicadas</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}

        {/* ── TAB CREADORES (Tastemakers) ───────────────────────────────────── */}
        {tab === "creadores" && (
          <section>
            <p className="mb-6 text-sm text-gray-500">
              Cohorte cerrada por invitación: solo un admin puede dar de alta a un creador. Nace ya
              verificado — no existe registro abierto ni estado pendiente.
            </p>

            {/* Invitar creador */}
            <form
              onSubmit={handleInviteTastemaker}
              className="mb-8 flex flex-wrap items-end gap-3 rounded-2xl border border-gray-200 p-6"
            >
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">ID de cuenta</span>
                <input
                  value={inviteAccountId}
                  onChange={(e) => setInviteAccountId(e.target.value)}
                  placeholder="UUID de la cuenta"
                  required
                  className="w-56 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-black focus:outline-none focus:border-black"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Tipo</span>
                <select
                  value={inviteType}
                  onChange={(e) => setInviteType(e.target.value as TastemakerType)}
                  className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
                >
                  {TASTEMAKER_TYPES.map((t) => (
                    <option key={t} value={t}>{TASTEMAKER_TYPE_LABELS[t]}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Nombre visible</span>
                <input
                  value={inviteDisplayName}
                  onChange={(e) => setInviteDisplayName(e.target.value)}
                  placeholder="Nombre público"
                  required
                  className="w-48 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-black focus:outline-none focus:border-black"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Bio (opcional)</span>
                <input
                  value={inviteBio}
                  onChange={(e) => setInviteBio(e.target.value)}
                  placeholder="Breve descripción"
                  className="w-56 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-black focus:outline-none focus:border-black"
                />
              </label>
              <button
                type="submit"
                disabled={inviting}
                className="rounded-full bg-black px-5 py-2 text-sm font-bold text-white hover:bg-gray-800 disabled:opacity-50 transition-opacity"
              >
                {inviting ? "Invitando…" : "Invitar creador"}
              </button>
              {inviteError && <p className="w-full text-xs font-semibold text-red-500">{inviteError}</p>}
            </form>

            {/* Filtro de estado */}
            <div className="mb-4 flex gap-2">
              {(["", "VERIFIED", "REVOKED"] as const).map((s) => (
                <button
                  key={s || "all"}
                  onClick={() => setTastemakerStatusFilter(s)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                    tastemakerStatusFilter === s ? "border-black bg-black text-white" : "border-gray-300 bg-white text-black hover:border-black"
                  }`}
                >
                  {s === "" ? "Todos" : s === "VERIFIED" ? "Verificados" : "Revocados"}
                </button>
              ))}
            </div>

            {tastemakersLoading && <p className="text-sm text-gray-500">Cargando…</p>}
            {tastemakersError && <p className="text-sm text-red-500">{tastemakersError}</p>}

            {!tastemakersLoading && !tastemakersError && (
              <div className="rounded-3xl border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50">
                      <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Nombre</th>
                      <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Tipo</th>
                      <th className="px-5 py-3 text-left font-bold text-xs uppercase tracking-widest text-gray-500">Estado</th>
                      <th className="px-5 py-3 text-right font-bold text-xs uppercase tracking-widest text-gray-500">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tastemakers.map((t, i) => (
                      <tr
                        key={t.id}
                        className={`${i % 2 === 0 ? "bg-white" : "bg-gray-50/50"} border-b border-gray-100 last:border-0`}
                      >
                        <td className="px-5 py-4 font-semibold">
                          <a href={`/tastemakers/${t.id}`} className="hover:underline">{t.displayName}</a>
                        </td>
                        <td className="px-5 py-4 text-gray-500">{TASTEMAKER_TYPE_LABELS[t.type]}</td>
                        <td className="px-5 py-4">{tastemakerStatusBadge(t.status)}</td>
                        <td className="px-5 py-4 text-right">
                          {t.status === "VERIFIED" && (
                            <button
                              disabled={revokingTastemakerId === t.id}
                              onClick={() => handleRevokeTastemaker(t.id)}
                              className="rounded-full border border-gray-300 px-4 py-1.5 text-xs font-bold text-gray-700 hover:border-black hover:text-black disabled:opacity-50 transition-all"
                            >
                              {revokingTastemakerId === t.id ? "…" : "Revocar"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {tastemakers.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-5 py-8 text-center text-sm text-gray-500">Sin creadores registrados</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ── TAB SELLOS ────────────────────────────────────────────────────── */}
        {tab === "sellos" && (
          <section className="max-w-xl">
            <p className="mb-6 text-sm text-gray-500">
              Revoca manualmente un sello del Pasaporte Digital de un usuario (fraude, duplicado, error).
              Esta acción no se puede deshacer.
            </p>
            <form onSubmit={handleRevokeStamp} className="space-y-4 rounded-2xl border border-gray-200 p-6">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
                  ID del sello
                </span>
                <input
                  value={stampId}
                  onChange={(e) => setStampId(e.target.value)}
                  placeholder="UUID del sello"
                  className="w-full rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-black focus:outline-none focus:border-black"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
                  Motivo
                </span>
                <select
                  value={reasonCode}
                  onChange={(e) => setReasonCode(e.target.value)}
                  className="w-full rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 focus:outline-none focus:border-black"
                >
                  <option value="FRAUD">Fraude</option>
                  <option value="DUPLICATE">Duplicado</option>
                  <option value="USER_REQUEST">Solicitud del usuario</option>
                  <option value="ADMIN_ERROR">Error administrativo</option>
                  <option value="OTHER">Otro</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-gray-500">
                  Detalle (opcional)
                </span>
                <textarea
                  value={revokeDetail}
                  onChange={(e) => setRevokeDetail(e.target.value)}
                  rows={3}
                  className="w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-black focus:outline-none focus:border-black"
                />
              </label>
              {revokeError && <p className="text-xs font-bold text-red-600">{revokeError}</p>}
              {revokeSuccess && <p className="text-xs font-bold text-black">Sello revocado correctamente.</p>}
              <button
                type="submit"
                disabled={revoking || !stampId.trim()}
                className="rounded-full bg-black px-6 py-2.5 text-sm font-bold uppercase tracking-widest text-white transition-all hover:bg-gray-800 disabled:opacity-50"
              >
                {revoking ? "Revocando…" : "Revocar sello"}
              </button>
            </form>
          </section>
        )}
        {tab === "reportes" && <JournalReports />}
      </main>
    </div>
  )
}
