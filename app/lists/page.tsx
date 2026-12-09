"use client"

import { useEffect, useState } from "react"
import { ListMusic, Plus } from "lucide-react"
import { Navbar } from "@/components/dashboard/navbar"
import { ListCard } from "@/components/lists/list-card"
import { CreateListModal } from "@/components/lists/create-list-modal"
import { getMyLists, getDiscoverLists, getFollowingLists, type CuratedListResponse } from "@/lib/api/curated-lists"

type Tab = "mine" | "discover" | "following"

const TAB_LABELS: Record<Tab, string> = {
  mine: "Mis listas",
  discover: "Descubrir",
  following: "Siguiendo",
}

export default function ListsPage() {
  const [tab, setTab] = useState<Tab>("mine")
  const [lists, setLists] = useState<CuratedListResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)

  function load() {
    setLoading(true)
    setError(null)
    const fetcher = tab === "mine" ? getMyLists : tab === "discover" ? getDiscoverLists : getFollowingLists
    fetcher(0, 50)
      .then((res) => setLists(res.content))
      .catch(() => setError("Error al cargar las listas."))
      .finally(() => setLoading(false))
  }

  useEffect(load, [tab])

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 pb-16 pt-24 md:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500">
              <ListMusic className="h-3 w-3" /> Listas curadas
            </p>
            <h1 className="mt-1 text-3xl font-black md:text-4xl">Tus colecciones</h1>
          </div>
          {tab === "mine" && (
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-1.5 rounded-full bg-black px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white transition-all hover:bg-gray-800"
            >
              <Plus className="h-3.5 w-3.5" /> Nueva lista
            </button>
          )}
        </div>

        <div className="mb-6 flex w-fit gap-1 rounded-full border border-gray-200 bg-gray-50 p-1">
          {(Object.keys(TAB_LABELS) as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-full px-4 py-2 text-xs font-bold transition-all ${
                tab === t ? "bg-black text-white" : "text-gray-500 hover:text-black"
              }`}
            >
              {TAB_LABELS[t]}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="py-16 text-center text-sm font-semibold text-gray-400">Cargando…</p>
        ) : error ? (
          <p className="py-16 text-center text-sm font-semibold text-red-600">{error}</p>
        ) : lists.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-gray-300 bg-gray-50 py-16 text-center">
            <p className="text-sm font-bold text-black">
              {tab === "mine"
                ? "Todavía no tienes listas"
                : tab === "discover"
                  ? "No hay listas públicas todavía"
                  : "No sigues ninguna lista"}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {lists.map((list) => (
              <ListCard key={list.listId} list={list} />
            ))}
          </div>
        )}
      </main>

      {showCreate && (
        <CreateListModal
          onClose={() => setShowCreate(false)}
          onSaved={() => {
            setShowCreate(false)
            load()
          }}
        />
      )}
    </div>
  )
}
