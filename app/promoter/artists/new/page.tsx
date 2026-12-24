"use client"

import Image from "next/image"
import { useRef, useState } from "react"
import { createArtist, searchSpotifyArtists } from "@/lib/api/artist"
import type { SpotifyArtistSuggestion } from "@/lib/api/types/artist"
import { ApiError } from "@/lib/api/client"
import {
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialBackLink,
  EditorialPageTitle,
  PromoterPage,
} from "@/components/ui/editorial"
import { useRouter } from "next/navigation"
import {
  Plus,
  Check,
  MapPin,
  Users,
  Euro,
  Camera,
  Sparkles,
  Zap,
  Music2,
  X,
  Tag,
  Mail,
  Link2,
  Search,
  Star,
  Upload,
  Trash2,
  CheckCircle2,
} from "lucide-react"

// ── Ciudades para selector de origen ────────────────────────────────────────

const CITIES: string[] = [
  // España
  "Barcelona, ES", "Madrid, ES", "Valencia, ES", "Sevilla, ES",
  "Bilbao, ES", "Málaga, ES", "Palma, ES", "Las Palmas, ES",
  "Zaragoza, ES", "A Coruña, ES", "Alicante, ES", "San Sebastián, ES",
  "Salamanca, ES", "Granada, ES", "Pamplona, ES", "Ibiza, ES",
  "Valladolid, ES", "Murcia, ES", "Tenerife, ES", "Burgos, ES",
  // Europa
  "Lisboa, PT", "Oporto, PT",
  "París, FR", "Berlín, DE", "Múnich, DE",
  "Amsterdam, NL", "Londres, GB", "Roma, IT", "Milán, IT",
  "Bruselas, BE", "Viena, AT", "Estocolmo, SE", "Oslo, NO",
  // Latam
  "Ciudad de México, MX", "Buenos Aires, AR",
  "Bogotá, CO", "Santiago, CL", "Lima, PE", "Medellín, CO",
]

// ── Géneros (label → valor enum backend) — mismo array que new-event ─────────

const GENRES: { label: string; value: string }[] = [
  { label: "Rock",        value: "ROCK" },
  { label: "Indie",       value: "INDIE" },
  { label: "Pop",         value: "POP" },
  { label: "Electrónica", value: "ELECTRONIC" },
  { label: "Techno",      value: "TECHNO" },
  { label: "House",       value: "HOUSE" },
  { label: "Jazz",        value: "JAZZ" },
  { label: "Hip-Hop",     value: "HIP_HOP" },
  { label: "Metal",       value: "METAL" },
  { label: "Flamenco",    value: "FLAMENCO" },
  { label: "R&B",         value: "R_AND_B" },
  { label: "Punk",        value: "PUNK" },
  { label: "Trap",        value: "TRAP" },
  { label: "Reggaeton",   value: "REGGAETON" },
  { label: "Latin Jazz",  value: "LATIN_JAZZ" },
  { label: "Clásica",     value: "CLASSICAL" },
]

const STATUS_OPTIONS = [
  { value: "available",   label: "Disponible",  hint: "Puede ser contratado ahora" },
  { value: "negotiating", label: "Negociando",  hint: "En conversaciones activas" },
  { value: "confirmed",   label: "Confirmado",  hint: "Fecha cerrada" },
  { value: "inactive",    label: "Inactivo",    hint: "Sin actividad reciente" },
]

const TAG_SUGGESTIONS = [
  "directo potente", "rider sencillo", "bilingüe", "gran formato",
  "festival", "íntimo", "banda propia", "DJ set", "acústico",
  "experiencia", "versátil", "exclusividad",
]

interface ArtistDraft {
  name: string
  origin: string
  genres: string[]       // enum values: "ROCK", "INDIE", …
  bio: string
  status: string
  fee: string
  contact: string
  socialSpotify: string
  socialInstagram: string
  followers: string
  imageFile: File | null
  imagePreview: string | null
  tags: string[]
  spotifyArtistId: string
  spotifyName: string
  spotifyImageUrl: string
  spotifyGenres: string[]
}

// ── Página ───────────────────────────────────────────────────────────────────
// Un solo formulario, todos los apartados visibles a la vez (colapsables) — no hay
// pasos. El artista se crea con una única llamada al guardar (no hay endpoints de
// guardado parcial por apartado, a diferencia del show).

export default function NewArtistPage() {
  const router = useRouter()
  const [draft, setDraft] = useState<ArtistDraft>({
    name: "",
    origin: "",
    genres: [],
    bio: "",
    status: "available",
    fee: "",
    contact: "",
    socialSpotify: "",
    socialInstagram: "",
    followers: "",
    imageFile: null,
    imagePreview: null,
    tags: [],
    spotifyArtistId: "",
    spotifyName: "",
    spotifyImageUrl: "",
    spotifyGenres: [],
  })

  const update = <K extends keyof ArtistDraft>(k: K, v: ArtistDraft[K]) =>
    setDraft((p) => ({ ...p, [k]: v }))

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const identityComplete = draft.name.trim().length > 0 && draft.genres.length > 0
  const professionalComplete = draft.bio.trim().length > 0 && draft.status !== ""
  const contactComplete = draft.contact.trim().length > 0
  const canSave = identityComplete && professionalComplete && contactComplete

  async function handleSave() {
    if (!canSave || saving) return
    setSaving(true)
    setSaveError(null)
    try {
      await createArtist(draft)
      router.push("/promoter/artists")
    } catch (e) {
      setSaveError(e instanceof ApiError ? e.message : "Error al guardar el artista. Inténtalo de nuevo.")
      setSaving(false)
    }
  }

  return (
    <PromoterPage>
        <EditorialBackLink href="/promoter/artists" label="ARTISTAS" />
        <EditorialPageTitle eyebrow="Nuevo artista" title={draft.name || "Sin nombre"} />

        <p className="mb-6 font-mono text-xs text-black/60">
          Rellena cada apartado — todos son visibles a la vez, sin pasos. Guarda el artista cuando lo tengas completo.
        </p>

        <div className="space-y-5">
          <IdentitySection draft={draft} update={update} complete={identityComplete} />
          <ProfessionalSection draft={draft} update={update} complete={professionalComplete} />
          <ContactSection draft={draft} update={update} complete={contactComplete} />
          <PreviewSection draft={draft} />
        </div>

        {/* CTA final */}
        <div className="mt-8 flex flex-col gap-2 border-t-2 border-black pt-6">
          <button
            onClick={handleSave}
            disabled={!canSave || saving}
            className={`h-14 w-full ${EDITORIAL_BTN_INVERSE}`}
          >
            {saving ? "Guardando…" : "Guardar artista"} <Zap className="h-4 w-4" />
          </button>
          {saveError && (
            <p className="text-center font-mono text-xs font-bold uppercase tracking-widest text-[#c42e00]">{saveError}</p>
          )}
          {!canSave && !saveError && (
            <p className="text-center font-mono text-[11px] text-black/65">
              Completa nombre, géneros, biografía, estado y contacto para poder guardar.
            </p>
          )}
        </div>
    </PromoterPage>
  )
}

// ── Envoltorio de apartado colapsable — mismo patrón que /promoter/new-event ─

function SectionCard({
  title,
  subtitle,
  icon: Icon,
  complete,
  defaultOpen = true,
  children,
}: {
  title: string
  subtitle: string
  icon: React.ElementType
  complete: boolean
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className={`p-6 ${EDITORIAL_CARD}`}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center border border-black ${complete ? "bg-black text-white" : "bg-white text-black"}`}>
            {complete ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-4 w-4" />}
          </div>
          <div>
            <h2 className="font-sans text-lg font-black uppercase tracking-tight text-black">{title}</h2>
            <p className="font-mono text-[11px] text-black/60">{subtitle}</p>
          </div>
        </div>
        <span className="shrink-0 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          {open ? "OCULTAR" : "MOSTRAR"}
        </span>
      </button>
      {open && <div className="mt-5">{children}</div>}
    </section>
  )
}

// ── Mapeo géneros Spotify → enums GresK ─────────────────────────────────────

const SPOTIFY_GENRE_MAP: [RegExp, string][] = [
  [/latin jazz/i,            "LATIN_JAZZ"],
  [/classical|cl[aá]sica/i,  "CLASSICAL"],
  [/flamenco/i,              "FLAMENCO"],
  [/reggaet[oó]n/i,          "REGGAETON"],
  [/hip.?hop|rap/i,          "HIP_HOP"],
  [/r&b|rhythm.?and.?blues/i,"R_AND_B"],
  [/trap/i,                  "TRAP"],
  [/metal/i,                 "METAL"],
  [/punk/i,                  "PUNK"],
  [/jazz/i,                  "JAZZ"],
  [/house/i,                 "HOUSE"],
  [/techno/i,                "TECHNO"],
  [/electr|edm|synth/i,      "ELECTRONIC"],
  [/indie/i,                 "INDIE"],
  [/pop/i,                   "POP"],
  [/rock/i,                  "ROCK"],
]

function mapSpotifyGenres(spotifyGenres: string[]): string[] {
  const result = new Set<string>()
  for (const g of spotifyGenres) {
    for (const [re, val] of SPOTIFY_GENRE_MAP) {
      if (re.test(g)) { result.add(val); break }
    }
  }
  return Array.from(result)
}

// ── Apartado: Identidad ──────────────────────────────────────────────────────

function IdentitySection({
  draft, update, complete,
}: {
  draft: ArtistDraft
  update: <K extends keyof ArtistDraft>(k: K, v: ArtistDraft[K]) => void
  complete: boolean
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [spotifyQuery, setSpotifyQuery] = useState("")
  const [spotifyResults, setSpotifyResults] = useState<SpotifyArtistSuggestion[]>([])
  const [spotifyLoading, setSpotifyLoading] = useState(false)
  const [spotifyError, setSpotifyError] = useState<string | null>(null)

  const isLinked = draft.spotifyArtistId !== ""

  async function handleSpotifySearch() {
    const q = spotifyQuery.trim()
    if (!q) return
    setSpotifyLoading(true)
    setSpotifyError(null)
    setSpotifyResults([])
    try {
      const results = await searchSpotifyArtists(q)
      setSpotifyResults(results)
      if (results.length === 0) setSpotifyError("Sin resultados en Spotify.")
    } catch {
      setSpotifyError("Error al conectar con Spotify. Inténtalo de nuevo.")
    } finally {
      setSpotifyLoading(false)
    }
  }

  function handleSpotifySelect(s: SpotifyArtistSuggestion) {
    update("spotifyArtistId", s.spotifyArtistId)
    update("spotifyName", s.name)
    update("spotifyImageUrl", s.imageUrl ?? "")
    update("spotifyGenres", s.genres)
    // Auto-relleno: nombre (si vacío) y géneros mapeados
    if (!draft.name.trim()) update("name", s.name)
    const mapped = mapSpotifyGenres(s.genres)
    if (mapped.length > 0) update("genres", mapped)
    // Imagen: usar la de Spotify como preview si no hay fichero propio
    if (!draft.imageFile && s.imageUrl) update("imagePreview", s.imageUrl)
    setSpotifyResults([])
    setSpotifyQuery("")
  }

  function handleSpotifyUnlink() {
    update("spotifyArtistId", "")
    update("spotifyName", "")
    update("spotifyImageUrl", "")
    update("spotifyGenres", [])
    // Si el preview viene de Spotify (no hay File), limpiarlo también
    if (!draft.imageFile) update("imagePreview", null)
  }

  const toggleGenre = (value: string) =>
    update("genres", draft.genres.includes(value)
      ? draft.genres.filter((x) => x !== value)
      : [...draft.genres, value])

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (draft.imagePreview && draft.imageFile) URL.revokeObjectURL(draft.imagePreview)
    update("imageFile", file)
    update("imagePreview", URL.createObjectURL(file))
  }

  function clearImage() {
    if (draft.imageFile) URL.revokeObjectURL(draft.imagePreview ?? "")
    update("imageFile", null)
    // Si hay imagen de Spotify, restaurarla; si no, limpiar
    update("imagePreview", draft.spotifyImageUrl || null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  return (
    <SectionCard
      title="Identidad"
      subtitle="Búscalo en Spotify o rellena los datos a mano"
      icon={Music2}
      complete={complete}
    >
      {/* Buscador Spotify */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <Label>Buscar en Spotify</Label>
          {isLinked && (
            <span className="bg-black px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-widest text-white">
              Vinculado
            </span>
          )}
        </div>

        {isLinked ? (
          <div className="overflow-hidden border border-black bg-white">
            <div className="flex items-center gap-4 p-4">
              {draft.spotifyImageUrl ? (
                <Image
                  src={draft.spotifyImageUrl}
                  alt={draft.spotifyName}
                  width={56}
                  height={56}
                  className="h-14 w-14 shrink-0 object-cover grayscale"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-black bg-[#F4F1EA]">
                  <Music2 className="h-6 w-6 text-black/60" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-sans text-sm font-black uppercase tracking-tight text-black">{draft.spotifyName}</p>
                {draft.spotifyGenres.length > 0 && (
                  <p className="mt-0.5 truncate font-mono text-[11px] text-black/60">
                    {draft.spotifyGenres.slice(0, 3).join(" · ")}
                  </p>
                )}
                <p className="mt-1 font-mono text-[11px] text-black/65">
                  Nombre, géneros e imagen pre-rellenados
                </p>
              </div>
              <button
                aria-label="Desvincular de Spotify"
                onClick={handleSpotifyUnlink}
                className="flex h-8 w-8 shrink-0 items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white"
                title="Desvincular"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex gap-2">
              <div className="flex flex-1 items-center gap-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
                <Search className="h-4 w-4 shrink-0 text-black/60" />
                <input
                  aria-label="Nombre del artista en Spotify"
                  type="text"
                  value={spotifyQuery}
                  onChange={(e) => setSpotifyQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleSpotifySearch() } }}
                  placeholder="Nombre del artista en Spotify…"
                  className="flex-1 bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/55"
                />
              </div>
              <button
                onClick={handleSpotifySearch}
                disabled={!spotifyQuery.trim() || spotifyLoading}
                className="flex h-14 shrink-0 items-center justify-center border border-black bg-black px-5 font-mono text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:border-black/20 disabled:bg-black/10 disabled:text-black/30"
              >
                {spotifyLoading ? "…" : "Buscar"}
              </button>
            </div>

            {spotifyError && (
              <p className="mt-3 font-mono text-[11px] text-black/60">{spotifyError}</p>
            )}

            {spotifyResults.length > 0 && (
              <div className="mt-3 space-y-2">
                {spotifyResults.map((s) => (
                  <button
                    key={s.spotifyArtistId}
                    onClick={() => handleSpotifySelect(s)}
                    className="flex w-full items-center gap-3 border border-black bg-white p-3 text-left transition-colors hover:bg-[#F4F1EA]"
                  >
                    {s.imageUrl ? (
                      <Image
                        src={s.imageUrl}
                        alt={s.name}
                        width={48}
                        height={48}
                        className="h-12 w-12 shrink-0 object-cover grayscale"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-black bg-[#F4F1EA]">
                        <Music2 className="h-5 w-5 text-black/60" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-sans text-sm font-black uppercase tracking-tight text-black">{s.name}</p>
                      <div className="mt-0.5 flex items-center gap-3 font-mono text-[11px] text-black/60">
                        {s.genres.length > 0 && <span>{s.genres.slice(0, 2).join(" · ")}</span>}
                        <span className="flex items-center gap-0.5">
                          <Users className="h-2.5 w-2.5" />
                          {s.followers.toLocaleString("es-ES")}
                        </span>
                        <span className="flex items-center gap-0.5">
                          <Star className="h-2.5 w-2.5" />
                          {s.popularity}
                        </span>
                      </div>
                    </div>
                    <Check className="h-4 w-4 shrink-0 text-black/55" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Separador */}
      <div className="mt-8 flex items-center gap-3">
        <span className="h-px flex-1 bg-black/20" />
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/65">
          {isLinked ? "Ajusta si es necesario" : "o rellena manualmente"}
        </span>
        <span className="h-px flex-1 bg-black/20" />
      </div>

      {/* Nombre + origen */}
      <div className="mt-6 space-y-4">
        <label className="block">
          <Label>Nombre artístico</Label>
          <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
            <input
              type="text"
              value={draft.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="Ej: Noa Vidal"
              maxLength={60}
              className="w-full bg-transparent font-sans text-lg font-black uppercase text-black outline-none placeholder:text-black/55"
            />
          </div>
        </label>
        <label className="block">
          <Label>Ciudad / Origen</Label>
          <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-black/60" />
              <select
                value={draft.origin}
                onChange={(e) => update("origin", e.target.value)}
                className="flex-1 bg-transparent font-mono text-sm text-black outline-none"
              >
                <option value="" disabled>Selecciona una ciudad…</option>
                {CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </label>
      </div>

      {/* Foto */}
      <div className="mt-8">
        <div className="mb-2 flex items-center justify-between">
          <Label>Foto del artista</Label>
          {isLinked && draft.spotifyImageUrl && !draft.imageFile && (
            <span className="font-mono text-[11px] text-black/65">Desde Spotify</span>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFile}
          className="hidden"
        />
        {draft.imagePreview ? (
          <div className="mt-2 overflow-hidden border border-black bg-white">
            <div className="relative aspect-[4/5] w-full sm:aspect-video">
              <Image
                src={draft.imagePreview}
                alt="Foto artista"
                fill
                sizes="(max-width: 1152px) 100vw, 1152px"
                className="object-cover grayscale"
              />
            </div>
            <div className="flex items-center justify-between gap-2 p-4">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
              >
                <Upload className="h-3 w-3" />
                {draft.imageFile ? "Reemplazar" : "Subir foto propia"}
              </button>
              <button
                onClick={clearImage}
                className="flex items-center gap-1.5 border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black/60 transition-colors hover:bg-black hover:text-white"
              >
                <Trash2 className="h-3 w-3" />
                Eliminar
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => fileInputRef.current?.click()}
            className="mt-2 flex w-full flex-col items-center justify-center gap-3 border-2 border-dashed border-black bg-white py-14 transition-colors hover:bg-[#F4F1EA]"
          >
            <div className="flex h-14 w-14 items-center justify-center border border-black bg-[#F4F1EA]">
              <Camera className="h-6 w-6 text-black" />
            </div>
            <p className="font-mono text-sm font-bold text-black">
              Haz click para subir la foto
            </p>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              JPG, PNG · Recomendado 800×800px
            </p>
          </button>
        )}
      </div>

      {/* Géneros */}
      <div className="mt-8">
        <div className="mb-2 flex items-center justify-between">
          <Label>Géneros musicales</Label>
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            {draft.genres.length} seleccionados
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {GENRES.map(({ label, value }) => {
            const sel = draft.genres.includes(value)
            return (
              <button
                key={value}
                onClick={() => toggleGenre(value)}
                className={`flex items-center justify-between border px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-widest transition-colors ${
                  sel
                    ? "border-black bg-black text-white"
                    : "border-black bg-white text-black hover:bg-black hover:text-white"
                }`}
              >
                <span>{label}</span>
                {sel ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </button>
            )
          })}
        </div>
      </div>
    </SectionCard>
  )
}

// ── Apartado: Perfil profesional ─────────────────────────────────────────────

function ProfessionalSection({
  draft, update, complete,
}: {
  draft: ArtistDraft
  update: <K extends keyof ArtistDraft>(k: K, v: ArtistDraft[K]) => void
  complete: boolean
}) {
  const [tagInput, setTagInput] = useState("")

  const addTag = () => {
    const t = tagInput.trim()
    if (!t || draft.tags.includes(t)) return
    update("tags", [...draft.tags, t])
    setTagInput("")
  }

  return (
    <SectionCard
      title="Perfil profesional"
      subtitle="Biografía, estado, caché y etiquetas para tu equipo"
      icon={Star}
      complete={complete}
    >
      {/* Biografía */}
      <label className="block">
        <Label>Biografía</Label>
        <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
          <textarea
            value={draft.bio}
            onChange={(e) => update("bio", e.target.value.slice(0, 600))}
            placeholder="Cuarteto barcelonés que mezcla… su tercer LP llega este otoño…"
            rows={5}
            className="w-full resize-none bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/55"
          />
          <p className="mt-1 text-right font-mono text-[11px] text-black/65">
            {draft.bio.length}/600
          </p>
        </div>
      </label>

      {/* Status */}
      <div className="mt-8">
        <Label>Estado</Label>
        <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s.value}
              onClick={() => update("status", s.value)}
              className={`flex items-center justify-between border p-4 text-left transition-colors ${
                draft.status === s.value
                  ? "border-black bg-black text-white"
                  : "border-black bg-white text-black hover:bg-[#F4F1EA]"
              }`}
            >
              <div>
                <p className="font-sans text-sm font-black uppercase tracking-tight">{s.label}</p>
                <p className={`font-mono text-[11px] ${draft.status === s.value ? "text-white/70" : "text-black/60"}`}>
                  {s.hint}
                </p>
              </div>
              {draft.status === s.value && <Check className="h-5 w-5 shrink-0" />}
            </button>
          ))}
        </div>
      </div>

      {/* Caché + Seguidores */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <Label>Caché aproximado</Label>
          <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
            <div className="flex items-center gap-2">
              <Euro className="h-4 w-4 text-black/60" />
              <input
                type="text"
                value={draft.fee}
                onChange={(e) => update("fee", e.target.value)}
                placeholder="500–1.500€"
                className="flex-1 bg-transparent font-mono font-mono text-sm font-bold text-black outline-none placeholder:text-black/55"
              />
            </div>
          </div>
        </label>
        <label className="block">
          <Label>Seguidores (aprox.)</Label>
          <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-black/60" />
              <input
                type="text"
                value={draft.followers}
                onChange={(e) => update("followers", e.target.value)}
                placeholder="12.4K"
                className="flex-1 bg-transparent font-mono font-mono text-sm font-bold text-black outline-none placeholder:text-black/55"
              />
            </div>
          </div>
        </label>
      </div>

      {/* Tags */}
      <div className="mt-8">
        <Label>Etiquetas internas</Label>
        <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-black/60" />
            <input
              aria-label="Etiqueta nueva"
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag() } }}
              placeholder="Ej: rider sencillo, versátil…"
              className="flex-1 bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/55"
            />
            <button aria-label="Añadir etiqueta" onClick={addTag} disabled={!tagInput.trim()}
              className="flex h-8 w-8 items-center justify-center border border-black bg-black text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:border-black/20 disabled:bg-black/10 disabled:text-black/30"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          {draft.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {draft.tags.map((t) => (
                <span key={t} className="flex items-center gap-1.5 border border-black bg-black px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-white">
                  {t}
                  <button aria-label={`Quitar la etiqueta ${t}`} onClick={() => update("tags", draft.tags.filter((x) => x !== t))}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
        {/* Sugerencias */}
        <div className="mt-3 flex flex-wrap gap-2">
          {TAG_SUGGESTIONS.filter((t) => !draft.tags.includes(t)).map((t) => (
            <button key={t} onClick={() => update("tags", [...draft.tags, t])}
              className="border border-dashed border-black/50 bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60 transition-colors hover:border-black hover:text-black"
            >
              + {t}
            </button>
          ))}
        </div>
      </div>
    </SectionCard>
  )
}

// ── Apartado: Contacto y redes ───────────────────────────────────────────────

function ContactSection({
  draft, update, complete,
}: {
  draft: ArtistDraft
  update: <K extends keyof ArtistDraft>(k: K, v: ArtistDraft[K]) => void
  complete: boolean
}) {
  return (
    <SectionCard
      title="Contacto y redes"
      subtitle="Email de contacto o manager y enlace a Instagram"
      icon={Mail}
      complete={complete}
    >
      {/* Email */}
      <label className="block">
        <Label>Email de contacto / Representante *</Label>
        <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-black/60" />
            <input
              type="email"
              value={draft.contact}
              onChange={(e) => update("contact", e.target.value)}
              placeholder="manager@artista.com"
              className="flex-1 bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/55"
            />
          </div>
        </div>
      </label>

      {/* Instagram */}
      <label className="block mt-8">
        <Label>Instagram (opcional)</Label>
        <div className="mt-2 border border-black bg-white p-4 focus-within:bg-[#F4F1EA]">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-black/60" />
            <input
              type="url"
              value={draft.socialInstagram}
              onChange={(e) => update("socialInstagram", e.target.value)}
              placeholder="https://instagram.com/artista"
              className="flex-1 bg-transparent font-mono text-sm text-black outline-none placeholder:text-black/55"
            />
          </div>
        </div>
      </label>

      {/* Resumen Spotify si ya está vinculado desde Identidad */}
      {draft.spotifyArtistId && (
        <div className={`mt-8 flex items-center gap-3 p-4 ${EDITORIAL_CARD}`}>
          {draft.spotifyImageUrl ? (
            <Image
              src={draft.spotifyImageUrl}
              alt={draft.spotifyName}
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 object-cover grayscale"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-black bg-[#F4F1EA]">
              <Music2 className="h-4 w-4 text-black/60" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
              Spotify vinculado
            </p>
            <p className="truncate font-sans text-sm font-black uppercase tracking-tight text-black">{draft.spotifyName}</p>
          </div>
          <span className="bg-black px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-widest text-white">
            ✓
          </span>
        </div>
      )}

      {/* Info de privacidad */}
      <div className={`mt-8 p-5 ${EDITORIAL_CARD}`}>
        <p className="font-mono text-[11px] leading-relaxed text-black/60">
          <span className="font-bold text-black">Solo tú verás esta información.</span>{" "}
          Los datos de contacto y el caché son privados y no se muestran al público en GresK.
        </p>
      </div>
    </SectionCard>
  )
}

// ── Apartado: Vista previa ───────────────────────────────────────────────────

function PreviewSection({ draft }: { draft: ArtistDraft }) {
  const genreLabels = draft.genres
    .map((v) => GENRES.find((g) => g.value === v)?.label ?? v)

  return (
    <SectionCard
      title="Vista previa"
      subtitle="Así quedará el artista antes de guardar"
      icon={Sparkles}
      complete
      defaultOpen={false}
    >
      <div className={`overflow-hidden ${EDITORIAL_CARD}`}>
        {draft.imagePreview ? (
          <div className="relative aspect-[16/9] w-full">
            <Image
              src={draft.imagePreview}
              alt={draft.name}
              fill
              sizes="(max-width: 1152px) 100vw, 1152px"
              className="object-cover grayscale"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <h2 className="font-sans text-3xl font-black uppercase leading-tight tracking-tight text-white md:text-4xl">
                {draft.name || "Sin nombre"}
              </h2>
              {draft.origin && (
                <p className="mt-1 flex items-center gap-1 text-sm font-bold text-white/80">
                  <MapPin className="h-3.5 w-3.5" />
                  {draft.origin}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="flex h-40 items-center justify-center bg-[#F4F1EA]">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-black/65">Sin foto</p>
          </div>
        )}

        <div className="space-y-4 p-6">
          {genreLabels.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {genreLabels.map((g) => (
                <span key={g} className="border border-black bg-white px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-black">
                  {g}
                </span>
              ))}
            </div>
          )}
          {draft.bio && (
            <p className="text-sm leading-relaxed text-black/80">{draft.bio}</p>
          )}
        </div>
      </div>
    </SectionCard>
  )
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
      {children}
    </span>
  )
}
