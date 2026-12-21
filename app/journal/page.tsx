"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { BookOpen, ChevronLeft, ChevronRight, Plus, Upload } from "lucide-react"
import { Navbar } from "@/components/dashboard/navbar"
import { JournalEntryCard, GENRE_LABELS } from "@/components/journal/journal-entry-card"
import { getMyJournalEntries, type JournalEntryResponse, type MusicGenre } from "@/lib/api/journal"
import { totalPages as pagesOf } from "@/lib/api/page"

const GENRE_FILTERS = Object.entries(GENRE_LABELS).map(([value, label]) => ({
  value: value as MusicGenre,
  label,
}))

const PAGE_SIZE = 10

export default function JournalPage() {
  const [entries, setEntries] = useState<JournalEntryResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [genre, setGenre] = useState<MusicGenre | null>(null)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    getMyJournalEntries({ genre: genre ?? undefined, page, size: PAGE_SIZE })
      .then((res) => {
        if (cancelled) return
        setEntries(res.content)
        setTotalPages(pagesOf(res))
        setTotal(res.total)
      })
      .catch(() => {
        if (!cancelled) setError("Error al cargar tu diario.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [genre, page])

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 pb-16 pt-24 md:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-500">
              <BookOpen className="h-3 w-3" /> Diario musical
            </p>
            <h1 className="mt-1 text-3xl font-black md:text-4xl">Tu historial de conciertos</h1>
            <p className="mt-1 text-sm font-medium text-gray-500">{total} entradas</p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/journal/import"
              className="flex items-center gap-1.5 rounded-full border border-gray-300 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-black transition-all hover:border-black"
            >
              <Upload className="h-3.5 w-3.5" /> Importar
            </Link>
            <Link
              href="/journal/new"
              className="flex items-center gap-1.5 rounded-full bg-black px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white transition-all hover:bg-gray-800"
            >
              <Plus className="h-3.5 w-3.5" /> Nueva entrada
            </Link>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          <button
            onClick={() => {
              setGenre(null)
              setPage(0)
            }}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
              genre === null ? "border-black bg-black text-white" : "border-gray-300 bg-white text-black hover:border-black"
            }`}
          >
            Todos
          </button>
          {GENRE_FILTERS.map((g) => (
            <button
              key={g.value}
              onClick={() => {
                setGenre(g.value)
                setPage(0)
              }}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                genre === g.value ? "border-black bg-black text-white" : "border-gray-300 bg-white text-black hover:border-black"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="py-16 text-center text-sm font-semibold text-gray-400">Cargando…</p>
        ) : error ? (
          <p className="py-16 text-center text-sm font-semibold text-red-600">{error}</p>
        ) : entries.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-gray-300 bg-gray-50 py-16 text-center">
            <p className="text-sm font-bold text-black">Todavía no tienes entradas</p>
            <p className="mt-1 text-xs text-gray-500">Añade el primer concierto que recuerdes.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => (
              <JournalEntryCard key={entry.entryId} entry={entry} />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-4">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-300 disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-bold text-gray-500">
              Página {page + 1} de {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-300 disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
