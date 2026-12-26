"use client"

import Image from "next/image"
import { useCallback, useEffect, useState } from "react"
import { getJournalReports, resolveJournalReport } from "@/lib/api/journal"
import type { ReportedJournalEntry } from "@/lib/api/types/journal"
import { allPages } from "@/lib/api/page"
import { photoUrl } from "@/lib/utils/image"

/** Fotos y vídeos del diario reportados desde las historias de Inicio. */
export function JournalReports() {
  const [reports, setReports] = useState<ReportedJournalEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(() => {
    setError(null)
    allPages(getJournalReports)
      .then(setReports)
      .catch((e: Error) => setError(e.message))
  }, [])

  useEffect(load, [load])

  async function resolve(entryId: string, action: "remove" | "dismiss") {
    setBusy(entryId)
    setError(null)
    try {
      await resolveJournalReport(entryId, action)
      setReports((list) => list?.filter((r) => r.entry.entryId !== entryId) ?? null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="max-w-3xl">
      <p className="mb-6 text-sm text-gray-500">
        Retirar oculta la entrada a todos menos a su autor. Descartar la deja visible (salvo para quien la reportó).
      </p>

      {error && (
        <p role="alert" className="mb-4 text-sm font-bold text-red-600">
          {error} <button onClick={load} className="underline">Reintentar</button>
        </p>
      )}
      {!reports && !error && <p className="text-sm text-gray-500">Cargando…</p>}
      {reports?.length === 0 && <p className="text-sm text-gray-500">No hay reportes pendientes.</p>}

      <ul className="space-y-4">
        {reports?.map(({ entry, authorName, reportCount, firstReportedAt }) => (
          <li key={entry.entryId} className="rounded-2xl border border-gray-200 p-5">
            <p className="text-sm font-bold text-black">
              {authorName ?? "Usuario"} · {entry.artistName ?? entry.venueName ?? "Entrada del diario"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {reportCount} {reportCount === 1 ? "reporte" : "reportes"} · desde el{" "}
              {new Date(firstReportedAt).toLocaleDateString("es-ES")}
            </p>
            {entry.notes && <p className="mt-2 text-sm text-gray-700">{entry.notes}</p>}
            <div className="mt-3 flex flex-wrap gap-3">
              {entry.media.map((m) =>
                m.mediaType === "VIDEO" ? (
                  <video key={m.mediaId} src={m.url} controls className="h-40 rounded-xl" />
                ) : (
                  <Image key={m.mediaId} src={photoUrl(m.url, { w: 600 })!} alt="Foto reportada" width={300} height={160} className="h-40 w-auto rounded-xl object-cover" />
                ),
              )}
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => resolve(entry.entryId, "remove")}
                disabled={busy === entry.entryId}
                className="rounded-full bg-black px-5 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
              >
                Retirar
              </button>
              <button
                onClick={() => resolve(entry.entryId, "dismiss")}
                disabled={busy === entry.entryId}
                className="rounded-full border border-gray-300 px-5 py-2 text-sm font-semibold text-black hover:border-black disabled:opacity-50"
              >
                Descartar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
