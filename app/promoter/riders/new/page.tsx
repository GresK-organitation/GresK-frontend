"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Loader2 } from "lucide-react"
import {
  EDITORIAL_BTN_INVERSE,
  EDITORIAL_CARD,
  EditorialBackLink,
  EditorialPageTitle,
  PromoterPage,
} from "@/components/ui/editorial"
import { HelpTip } from "@/components/ui/help-tip"
import { getMyArtists } from "@/lib/api/artist"
import type { PromoterArtist } from "@/lib/api/types/artist"
import { cloneRider, createRider, createRiderFromTemplate, getArtistRiders, updateRider } from "@/lib/api/rider"
import type { RiderResponse, RiderTemplate } from "@/lib/api/types/rider"
import { errorMessage, loadFailed, toast } from "@/lib/toast"

/** De dónde parte el rider nuevo: en blanco, una plantilla o un rider anterior del artista. */
type Start = "blank" | `template:${RiderTemplate}` | `copy:${string}`

const TEMPLATES: { id: RiderTemplate; title: string; text: string }[] = [
  { id: "rock-band", title: "Banda", text: "Batería, amplificadores, voces, catering y camerino." },
  { id: "dj-set", title: "DJ set", text: "Mesa, reproductores, monitor, bebidas y traslados." },
  { id: "acoustic-duo", title: "Dúo acústico", text: "PA pequeña, micrófonos, agua y espacio privado." },
]

const FIELD = "w-full border border-black bg-white px-3 py-2 text-sm text-black outline-none focus:bg-[#F4F1EA]"

export default function NewRiderPage() {
  return (
    <Suspense>
      <NewRider />
    </Suspense>
  )
}

function NewRider() {
  const router = useRouter()
  // ?artistId=… llega desde el aviso «sin rider» de la lista.
  const requestedArtist = useSearchParams().get("artistId")

  const [artists, setArtists] = useState<PromoterArtist[] | null>(null)
  const [artistId, setArtistId] = useState(requestedArtist ?? "")
  const [name, setName] = useState("")
  const [start, setStart] = useState<Start>("blank")
  const [previous, setPrevious] = useState<RiderResponse[]>([])
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    getMyArtists().then(setArtists).catch(loadFailed("los artistas"))
  }, [])

  useEffect(() => {
    if (!artistId) return
    let cancelled = false
    getArtistRiders(artistId)
      .then((list) => { if (!cancelled) setPrevious(list) })
      .catch(loadFailed("los riders anteriores"))
    return () => { cancelled = true }
  }, [artistId])

  /** Al cambiar de artista, sus riders anteriores dejan de valer como punto de partida. */
  function chooseArtist(id: string) {
    setArtistId(id)
    setPrevious([])
    setStart((s) => (s.startsWith("copy:") ? "blank" : s))
  }

  const artistName = artists?.find((a) => a.id === artistId)?.name
  const suggestedName = artistName ? `${artistName} ${new Date().getFullYear()}` : "Rider principal"

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!artistId) return
    setCreating(true)
    const finalName = name.trim() || suggestedName
    try {
      let id: string
      if (start.startsWith("template:")) {
        id = (await createRiderFromTemplate(start.slice("template:".length) as RiderTemplate, artistId, finalName)).id
      } else if (start.startsWith("copy:")) {
        const copy = await cloneRider(start.slice("copy:".length))
        // La copia nace como «… (copia)»: se le pone el nombre elegido, conservando lo copiado.
        await updateRider(copy.id, {
          name: finalName,
          soundCheckDurationMinutes: copy.soundCheckDurationMinutes,
          soundCheckNotes: copy.soundCheckNotes,
          additionalNotes: copy.additionalNotes,
          hospitalityNotes: copy.hospitalityNotes,
        })
        id = copy.id
      } else {
        id = (await createRider(artistId, finalName)).id
      }
      router.push(`/promoter/riders/${id}/edit`)
    } catch (err) {
      toast.error(errorMessage(err, "No se pudo crear el rider"))
      setCreating(false)
    }
  }

  const option = (value: Start, title: string, text: string) => (
    <label key={value} className={`flex cursor-pointer items-start gap-3 border p-4 ${start === value ? "border-black bg-[#F4F1EA]" : "border-black/30 bg-white"}`}>
      <input type="radio" name="start" checked={start === value} onChange={() => setStart(value)} className="mt-1 accent-black" />
      <span>
        <span className="block text-sm font-black text-black">{title}</span>
        <span className="block text-xs text-black/70">{text}</span>
      </span>
    </label>
  )

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/riders" label="RIDERS" />
      <EditorialPageTitle
        eyebrow="Riders"
        title="Nuevo rider"
        help={<HelpTip term="rider" />}
        description="Elige el artista y desde dónde empezar. Podrás cambiarlo todo después."
      />

      <form onSubmit={handleCreate} className="space-y-6">
        <div className={`grid gap-4 p-5 sm:grid-cols-2 ${EDITORIAL_CARD}`}>
          <label className="block text-sm font-semibold text-black">
            Artista
            <select value={artistId} onChange={(e) => chooseArtist(e.target.value)} required className={`mt-1 ${FIELD}`}>
              <option value="">Selecciona artista…</option>
              {artists?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            {artists?.length === 0 && (
              <span className="mt-1 block text-xs font-normal">
                Primero <Link href="/promoter/artists/new" className="underline">crea un artista</Link>.
              </span>
            )}
          </label>
          <label className="block text-sm font-semibold text-black">
            Nombre del rider
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={suggestedName} maxLength={80} className={`mt-1 ${FIELD}`} />
          </label>
        </div>

        <fieldset className="space-y-3">
          <legend className="mb-2 text-sm font-semibold text-black">Empezar desde</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {TEMPLATES.map((t) => option(`template:${t.id}`, `Plantilla · ${t.title}`, t.text))}
            {previous.map((r) => option(`copy:${r.id}`, `Copia de «${r.name}»`, `${r.lineItems.length} ítems, con escenario y notas.`))}
            {option("blank", "En blanco", "Añade tú cada necesidad.")}
          </div>
        </fieldset>

        <button type="submit" disabled={!artistId || creating} className={EDITORIAL_BTN_INVERSE}>
          {creating && <Loader2 className="h-4 w-4 animate-spin" />}
          Crear rider
        </button>
      </form>
    </PromoterPage>
  )
}
