"use client"

import { useState, useEffect, useCallback } from "react"
import { listUsers, suspendUser, activateUser } from "@/lib/api/account"
import type { AdminAccount } from "@/lib/api/types/account"
import { totalPages } from "@/lib/api/page"
import { CITIES, Pager, STATUS_OPTIONS, statusBadge } from "./shared"

/** Cuentas de fans: filtrar, suspender y reactivar. Sigue montada al cambiar de pestaña para no perder lo escrito. */
export function UsersTab({ active }: { active: boolean }) {
  const [users, setUsers] = useState<AdminAccount[]>([])
  const [userPage, setUserPage] = useState(0)
  const [userPages, setUserPages] = useState(1)
  const [userStatus, setUserStatus] = useState("")
  const [userCity, setUserCity] = useState("")
  const [usersLoading, setUsersLoading] = useState(false)
  const [usersError, setUsersError] = useState<string | null>(null)
  const [actionUserId, setActionUserId] = useState<string | null>(null)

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
    if (active) fetchUsers()
  }, [active, fetchUsers])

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

  if (!active) return null

  return (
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
  )
}
