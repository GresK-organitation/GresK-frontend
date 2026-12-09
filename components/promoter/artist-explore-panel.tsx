"use client"

import { useEffect, useState } from "react"
import { EDITORIAL_BTN_INVERSE, EDITORIAL_INPUT, SkeletonBlock } from "@/components/ui/editorial"
import { ApiException } from "@/lib/api/client"
import { getExploreProfile, saveExploreProfile } from "@/lib/api/explore-profile"

const LABEL = "block font-mono text-[11px] font-bold uppercase tracking-widest text-black/65"
const HINT = "mt-1 text-sm text-black/65"

const list = (value: string) =>
  value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean)

/** Pestaña "Explora" de la ficha: si el artista aparece y cómo se presenta al público. */
export function ArtistExplorePanel({ artistId }: { artistId: string }) {
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [visible, setVisible] = useState(true)
  const [city, setCity] = useState("")
  const [styleTags, setStyleTags] = useState("")
  const [soundsLike, setSoundsLike] = useState("")

  useEffect(() => {
    let cancelled = false
    getExploreProfile(artistId)
      .then((p) => {
        if (cancelled) return
        setVisible(p.visible)
        setCity(p.city ?? "")
        setStyleTags(p.styleTags.join(", "))
        setSoundsLike(p.soundsLike.join(", "))
      })
      // Sin los datos actuales no se muestra el formulario: guardar los pisaría con vacíos.
      .catch(() => !cancelled && setLoadFailed(true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [artistId])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      await saveExploreProfile(artistId, {
        visible,
        city: city.trim() || null,
        styleTags: list(styleTags),
        soundsLike: list(soundsLike),
      })
      setMessage({ ok: true, text: "Guardado" })
    } catch (err) {
      setMessage({ ok: false, text: err instanceof ApiException ? err.message : "No se pudo guardar" })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <SkeletonBlock className="h-40" />
  if (loadFailed) {
    return <p className="font-mono text-xs font-bold uppercase text-[#FF3B00]">[ ! ] No se pudo cargar</p>
  }

  return (
    <form onSubmit={submit} className="space-y-4 border border-black bg-white p-4">
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} className="h-5 w-5 accent-black" />
        <span className="text-sm font-bold text-black">Visible en Explora</span>
      </label>
      <div>
        <label htmlFor={`city-${artistId}`} className={LABEL}>Ciudad</label>
        <input id={`city-${artistId}`} value={city} onChange={(e) => setCity(e.target.value)} maxLength={100} className={EDITORIAL_INPUT} />
        <p className={HINT}>De dónde es el grupo. Vacía, se toma del origen del artista.</p>
      </div>
      <div>
        <label htmlFor={`tags-${artistId}`} className={LABEL}>Estilo</label>
        <input id={`tags-${artistId}`} value={styleTags} onChange={(e) => setStyleTags(e.target.value)} placeholder="post-punk, copla electrónica" className={EDITORIAL_INPUT} />
        <p className={HINT}>Hasta 3 etiquetas con tus palabras, separadas por comas.</p>
      </div>
      <div>
        <label htmlFor={`like-${artistId}`} className={LABEL}>Suena a</label>
        <input id={`like-${artistId}`} value={soundsLike} onChange={(e) => setSoundsLike(e.target.value)} placeholder="Triángulo de Amor Bizarro" className={EDITORIAL_INPUT} />
        <p className={HINT}>Hasta 2 referencias conocidas, separadas por comas.</p>
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={saving} className={EDITORIAL_BTN_INVERSE}>
          {saving ? "Guardando…" : "Guardar"}
        </button>
        {message && (
          <p role="status" className={`text-sm font-bold ${message.ok ? "text-black" : "text-[#FF3B00]"}`}>
            {message.ok ? "[ ✓ ] " : "[ ! ] "}
            {message.text}
          </p>
        )}
      </div>
    </form>
  )
}
