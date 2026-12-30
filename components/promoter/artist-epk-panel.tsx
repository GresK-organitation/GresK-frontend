"use client"

import { useState } from "react"
import {
  FileText,
  Upload,
  Share2,
  Archive,
  Check,
  Download,
  ChevronDown,
  Loader2,
} from "lucide-react"
import type { EpkAssetResponse, EpkAssetType } from "@/lib/api/types/artist"
import {
  getEpkAssets,
  uploadEpkAsset,
  addEpkAssetVersion,
  archiveEpkAsset,
  generateEpkShareLink,
  revokeEpkShareLink,
  getEpkPublicDownloadUrl,
} from "@/lib/api/artist"
import { useLoad } from "@/hooks/use-load"
import { errorMessage } from "@/lib/toast"
import { ApiError } from "@/lib/api/client"

const TYPE_LABELS: Record<EpkAssetType, string> = {
  DOSSIER: "Dossier",
  LOGO_VECTOR: "Logo vectorial",
  PRESS_PHOTO: "Foto de prensa",
  RIDER: "Rider",
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function ArtistEpkPanel({ artistId }: { artistId: string }) {
  const { data: assets = [], error, loading, reload } = useLoad(artistId, () => getEpkAssets(artistId))
  const [showUpload, setShowUpload] = useState(false)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          Repositorio EPK
        </p>
        <button
          onClick={() => setShowUpload((v) => !v)}
          className="flex items-center gap-1.5 border border-black bg-black px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
        >
          <Upload className="h-3 w-3" />
          Subir archivo
        </button>
      </div>

      {showUpload && (
        <UploadAssetForm
          artistId={artistId}
          onDone={() => { setShowUpload(false); reload() }}
          onCancel={() => setShowUpload(false)}
        />
      )}

      {loading && (
        <div className="flex items-center gap-2 border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">
          <Loader2 className="h-4 w-4 animate-spin" />
          Cargando EPK…
        </div>
      )}

      {!loading && error && (
        <div className="border border-black bg-white p-4 font-mono text-xs uppercase tracking-widest text-black/60">
          {errorMessage(error, "No se pudo cargar el EPK")}
        </div>
      )}

      {!loading && !error && assets.length === 0 && (
        <div className="border border-dashed border-black/40 bg-white p-6 text-center font-mono text-xs uppercase tracking-widest text-black/65">
          Sin archivos en el EPK todavía.
        </div>
      )}

      {!loading && !error && assets.length > 0 && (
        <div className="space-y-3">
          {assets.map((asset) => (
            <EpkAssetCard key={asset.id} artistId={artistId} asset={asset} onChanged={reload} />
          ))}
        </div>
      )}
    </div>
  )
}

function UploadAssetForm({
  artistId,
  onDone,
  onCancel,
}: {
  artistId: string
  onDone: () => void
  onCancel: () => void
}) {
  const [type, setType] = useState<EpkAssetType>("DOSSIER")
  const [label, setLabel] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    if (!label.trim() || !file) return
    setSaving(true)
    setError(null)
    try {
      await uploadEpkAsset(artistId, { type, label: label.trim() }, file)
      onDone()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Error al subir el archivo")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3 border border-black bg-white p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            Tipo
          </span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as EpkAssetType)}
            className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA]"
          >
            {(Object.keys(TYPE_LABELS) as EpkAssetType[]).map((t) => (
              <option key={t} value={t}>{TYPE_LABELS[t]}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            Etiqueta
          </span>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Dossier prensa 2026"
            className="mt-1 w-full border border-black bg-white px-3 py-2 font-mono text-sm text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
          />
        </label>
      </div>
      <label className="block">
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          Archivo
        </span>
        <input
          type="file"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="mt-1 w-full font-mono text-xs text-black/70 file:mr-3 file:border-0 file:bg-black file:px-3 file:py-1.5 file:font-mono file:text-[11px] file:font-bold file:uppercase file:tracking-widest file:text-white"
        />
      </label>
      {error && <p className="font-mono text-xs font-bold text-black/70">{error}</p>}
      <div className="flex items-center justify-end gap-2">
        <button
          onClick={onCancel}
          className="border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
        >
          Cancelar
        </button>
        <button
          onClick={handleSubmit}
          disabled={!label.trim() || !file || saving}
          className="border border-black bg-black px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
        >
          {saving ? "Subiendo…" : "Subir"}
        </button>
      </div>
    </div>
  )
}

function EpkAssetCard({
  artistId,
  asset,
  onChanged,
}: {
  artistId: string
  asset: EpkAssetResponse
  onChanged: () => void
}) {
  const [showVersions, setShowVersions] = useState(false)
  const [showShare, setShowShare] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const current = asset.versions[asset.versions.length - 1] as (typeof asset.versions)[number] | undefined
  const olderVersions = asset.versions.slice(0, -1).reverse()

  async function handleNewVersion(file: File) {
    setBusy(true)
    setError(null)
    try {
      await addEpkAssetVersion(artistId, asset.id, file)
      onChanged()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Error al añadir la nueva versión")
    } finally {
      setBusy(false)
    }
  }

  async function handleArchive() {
    setBusy(true)
    setError(null)
    try {
      await archiveEpkAsset(artistId, asset.id)
      onChanged()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Error al archivar el archivo")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="border border-black bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="border border-black/40 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/70">
              {TYPE_LABELS[asset.type]}
            </span>
            {asset.archived && (
              <span className="border border-black/20 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
                Archivado
              </span>
            )}
          </div>
          <h4 className="mt-1.5 font-sans font-sans text-sm font-black text-black">{asset.label}</h4>
          {current && (
            <a
              href={current.downloadUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 flex items-center gap-1.5 font-mono text-xs font-bold text-black transition-colors hover:text-[#c42e00]"
            >
              <Download className="h-3 w-3" />
              {current.fileName} · {formatBytes(current.fileSizeBytes)} · v{current.versionNumber}
            </a>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <label
            className={`flex h-8 w-8 cursor-pointer items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white ${asset.archived ? "pointer-events-none opacity-30" : ""}`}
            title="Subir nueva versión"
          >
            <Upload className="h-3.5 w-3.5" />
            <input
              type="file"
              className="hidden"
              disabled={asset.archived || busy}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void handleNewVersion(f)
                e.target.value = ""
              }}
            />
          </label>
          <button
            aria-label="Compartir"
            onClick={() => setShowShare((v) => !v)}
            className="flex h-8 w-8 items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
            title="Compartir"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
          {!asset.archived && (
            <button
              aria-label="Archivar"
              onClick={handleArchive}
              disabled={busy}
              className="flex h-8 w-8 items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white disabled:opacity-40"
              title="Archivar"
            >
              <Archive className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {error && <p className="mt-2 font-mono text-xs font-bold text-black/70">{error}</p>}

      {olderVersions.length > 0 && (
        <div className="mt-2">
          <button
            onClick={() => setShowVersions((v) => !v)}
            className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:text-[#c42e00]"
          >
            {olderVersions.length} versión{olderVersions.length > 1 ? "es" : ""} anterior{olderVersions.length > 1 ? "es" : ""}
            <ChevronDown className={`h-3 w-3 transition-transform ${showVersions ? "rotate-180" : ""}`} />
          </button>
          {showVersions && (
            <ul className="mt-1.5 space-y-1">
              {olderVersions.map((v) => (
                <li key={v.versionNumber}>
                  <a
                    href={v.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 font-mono text-xs text-black/60 transition-colors hover:text-[#c42e00]"
                  >
                    <Download className="h-3 w-3" />
                    {v.fileName} · v{v.versionNumber} · {formatBytes(v.fileSizeBytes)}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {showShare && (
        <ShareLinkForm
          artistId={artistId}
          asset={asset}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  )
}

function ShareLinkForm({
  artistId,
  asset,
  onClose,
}: {
  artistId: string
  asset: EpkAssetResponse
  onClose: () => void
}) {
  const [versionNumber, setVersionNumber] = useState<string>("")
  const [expiresInHours, setExpiresInHours] = useState("72")
  const [maxDownloads, setMaxDownloads] = useState("")
  const [link, setLink] = useState<{ url: string; id: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleGenerate() {
    const hours = Number(expiresInHours)
    if (!hours || hours <= 0) return
    setSaving(true)
    setError(null)
    try {
      const res = await generateEpkShareLink(artistId, asset.id, {
        expiresInHours: hours,
        ...(versionNumber ? { versionNumber: Number(versionNumber) } : {}),
        ...(maxDownloads ? { maxDownloads: Number(maxDownloads) } : {}),
      })
      setLink({ url: getEpkPublicDownloadUrl(res.publicUrl), id: res.id })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Error al generar el enlace")
    } finally {
      setSaving(false)
    }
  }

  async function handleCopy() {
    if (!link) return
    await navigator.clipboard.writeText(link.url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  async function handleRevoke() {
    if (!link) return
    setSaving(true)
    setError(null)
    try {
      await revokeEpkShareLink(artistId, link.id)
      setLink(null)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Error al revocar el enlace")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mt-3 space-y-3 border border-black/30 bg-[#F4F1EA] p-3">
      {!link ? (
        <>
          <div className="grid gap-2 sm:grid-cols-3">
            <label className="block">
              <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/60">
                Versión
              </span>
              <select
                value={versionNumber}
                onChange={(e) => setVersionNumber(e.target.value)}
                className="mt-1 w-full border border-black bg-white px-2 py-1.5 font-mono text-xs text-black outline-none focus:bg-[#F4F1EA]"
              >
                <option value="">Actual</option>
                {asset.versions.map((v) => (
                  <option key={v.versionNumber} value={v.versionNumber}>v{v.versionNumber}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/60">
                Caduca en (horas)
              </span>
              <input
                type="number"
                min={1}
                value={expiresInHours}
                onChange={(e) => setExpiresInHours(e.target.value)}
                className="mt-1 w-full border border-black bg-white px-2 py-1.5 font-mono text-xs text-black outline-none focus:bg-[#F4F1EA]"
              />
            </label>
            <label className="block">
              <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-black/60">
                Máx. descargas
              </span>
              <input
                type="number"
                min={1}
                placeholder="Sin límite"
                value={maxDownloads}
                onChange={(e) => setMaxDownloads(e.target.value)}
                className="mt-1 w-full border border-black bg-white px-2 py-1.5 font-mono text-xs text-black outline-none focus:bg-[#F4F1EA] placeholder:text-black/55"
              />
            </label>
          </div>
          {error && <p className="font-mono text-xs font-bold text-black/70">{error}</p>}
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={onClose}
              className="border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
            >
              Cerrar
            </button>
            <button
              onClick={handleGenerate}
              disabled={saving}
              className="border border-black bg-black px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
            >
              {saving ? "Generando…" : "Generar enlace"}
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <input
            aria-label="Enlace para compartir"
            readOnly
            value={link.url}
            className="min-w-0 flex-1 border border-black bg-white px-2 py-1.5 font-mono text-xs text-black/70"
          />
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
          >
            {copied ? <Check className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
            {copied ? "Copiado" : "Copiar"}
          </button>
          <button
            onClick={handleRevoke}
            disabled={saving}
            className="border border-black bg-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white disabled:opacity-40"
          >
            Revocar
          </button>
        </div>
      )}
    </div>
  )
}
