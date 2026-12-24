"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronLeft, Plus, Trash2, Upload } from "lucide-react"
import { bulkCreateJournalEntries } from "@/lib/api/journal"
import type { CreateJournalEntryRequest, DatePrecision, MusicGenre } from "@/lib/api/types/journal"

interface ImportRow {
  key: string
  artistName: string
  date: string
  datePrecision: DatePrecision
  venueName: string
  city: string
  genre: MusicGenre | ""
}

function emptyRow(): ImportRow {
  return {
    key: crypto.randomUUID(),
    artistName: "",
    date: "",
    datePrecision: "EXACT_DATE",
    venueName: "",
    city: "",
    genre: "",
  }
}

const MAX_ROWS = 100

export default function JournalImportPage() {
  const router = useRouter()
  const [rows, setRows] = useState<ImportRow[]>([emptyRow(), emptyRow(), emptyRow()])
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<{ createdCount: number; failures: { index: number; reason: string }[] } | null>(null)

  function updateRow(key: string, patch: Partial<ImportRow>) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }

  function addRow() {
    if (rows.length >= MAX_ROWS) return
    setRows((rs) => [...rs, emptyRow()])
  }

  function removeRow(key: string) {
    setRows((rs) => rs.filter((r) => r.key !== key))
  }

  async function handleSubmit() {
    setSubmitting(true)
    setResult(null)
    const validRows = rows.filter((r) => r.artistName.trim() && r.date.trim())
    const entries: CreateJournalEntryRequest[] = validRows.map((r) => ({
      artistName: r.artistName,
      date: r.date,
      datePrecision: r.datePrecision,
      venueName: r.venueName || null,
      city: r.city || null,
      genre: r.genre || null,
      visibility: "PRIVATE",
    }))
    try {
      const res = await bulkCreateJournalEntries({ entries })
      setResult({ createdCount: res.created.length, failures: res.failures })
      if (res.failures.length === 0) {
        router.push("/journal")
      } else {
        // Dejar solo las filas que fallaron para poder corregirlas y reenviar.
        const failedRows = res.failures.map((f) => validRows[f.index]).filter((r): r is ImportRow => Boolean(r))
        setRows(failedRows.length > 0 ? failedRows : rows)
      }
    } catch {
      setResult({ createdCount: 0, failures: [{ index: -1, reason: "Error al importar. Inténtalo de nuevo." }] })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center gap-4 px-6 py-5">
          <Link
            href="/journal"
            aria-label="Volver al diario"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 hover:border-black"
          >
            <ChevronLeft className="h-5 w-5 text-black" />
          </Link>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Importar en bloque</p>
            <h1 className="text-lg font-black text-black">Añade tu historial</h1>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 pb-32 pt-8">
        <p className="mb-6 text-sm text-gray-500">
          Añade tantos conciertos como recuerdes. Cada fila necesita al menos artista y fecha.
        </p>

        {result && result.failures.length > 0 && (
          <div className="mb-6 rounded-3xl border border-red-200 bg-red-50 p-5">
            <p className="text-sm font-bold text-red-700">
              {result.createdCount} entradas creadas, {result.failures.length} con errores
            </p>
            <ul className="mt-2 space-y-1 text-xs text-red-600">
              {result.failures.map((f, i) => (
                <li key={i}>
                  {f.index >= 0 ? `Fila ${f.index + 1}: ` : ""}
                  {f.reason}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-red-600">Corrige las filas señaladas abajo y vuelve a enviar.</p>
          </div>
        )}

        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.key} className="grid grid-cols-2 gap-2 rounded-2xl border border-gray-200 bg-white p-3 sm:grid-cols-12">
              <input
                aria-label="Artista"
                value={row.artistName}
                onChange={(e) => updateRow(row.key, { artistName: e.target.value })}
                placeholder="Artista"
                className="col-span-2 rounded-xl border border-gray-200 px-3 py-2 text-sm sm:col-span-3 focus:border-black focus:outline-none"
              />
              <input
                aria-label="Fecha"
                type="date"
                value={row.date}
                onChange={(e) => updateRow(row.key, { date: e.target.value })}
                className="min-w-0 rounded-xl border border-gray-200 px-3 py-2 text-sm sm:col-span-2 focus:border-black focus:outline-none"
              />
              <select
                aria-label="Precisión de la fecha"
                value={row.datePrecision}
                onChange={(e) => updateRow(row.key, { datePrecision: e.target.value as DatePrecision })}
                className="min-w-0 rounded-xl border border-gray-200 px-2 py-2 text-xs sm:col-span-2 focus:border-black focus:outline-none"
              >
                <option value="EXACT_DATE">Exacta</option>
                <option value="MONTH">Mes</option>
                <option value="YEAR">Año</option>
              </select>
              <input
                aria-label="Sala"
                value={row.venueName}
                onChange={(e) => updateRow(row.key, { venueName: e.target.value })}
                placeholder="Sala"
                className="min-w-0 rounded-xl border border-gray-200 px-3 py-2 text-sm sm:col-span-2 focus:border-black focus:outline-none"
              />
              <input
                aria-label="Ciudad"
                value={row.city}
                onChange={(e) => updateRow(row.key, { city: e.target.value })}
                placeholder="Ciudad"
                className="min-w-0 rounded-xl border border-gray-200 px-3 py-2 text-sm sm:col-span-2 focus:border-black focus:outline-none"
              />
              <button
                aria-label="Quitar fila"
                onClick={() => removeRow(row.key)}
                className="col-span-2 flex items-center justify-center py-2 text-gray-500 hover:text-black sm:col-span-1 sm:py-0"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={addRow}
          disabled={rows.length >= MAX_ROWS}
          className="mt-4 flex items-center gap-1.5 rounded-full border border-dashed border-gray-300 px-4 py-2 text-xs font-bold uppercase tracking-widest text-gray-500 hover:border-black hover:text-black disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" /> Añadir fila
        </button>
      </main>

      <div className="fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white p-6">
        <div className="mx-auto max-w-3xl">
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-black text-sm font-bold uppercase tracking-widest text-white hover:bg-gray-800 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" /> {submitting ? "Importando…" : "Importar historial"}
          </button>
        </div>
      </div>
    </div>
  )
}
