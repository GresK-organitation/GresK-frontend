"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { getMyArtists } from "@/lib/api/artist"
import { getBookings } from "@/lib/api/booking"
import { createTour } from "@/lib/api/logistics"
import { useLoad } from "@/hooks/use-load"
import { useSubmit } from "@/hooks/use-submit"
import { toLegs } from "@/lib/promoter/tours"
import { EditorialBackLink, EditorialPageTitle, EmptyBlock, PromoterPage, SkeletonBlock } from "@/components/ui/editorial"
import { Field, FIELD } from "@/components/promoter/show/expenses/parts"
import { availableFor, BookingPicker } from "@/components/promoter/tours/booking-picker"
import { FormFooter, orNull } from "@/components/promoter/tours/parts"
import { TourFields } from "@/components/promoter/tours/tour-fields"

export default function NewTourPage() {
  const router = useRouter()
  const { data, error: loadError } = useLoad("nueva-gira", async () => {
    const [artists, bookings] = await Promise.all([getMyArtists(), getBookings()])
    return { artists, bookings }
  })
  const [artistId, setArtistId] = useState("")
  const [selected, setSelected] = useState<string[]>([])
  const [draft, setDraft] = useState({ name: "", startDate: "", endDate: "", notes: "" })
  const { busy, error, submit } = useSubmit()

  const bookings = data ? availableFor(data.bookings, artistId) : []
  const legs = toLegs(bookings.filter((b) => selected.includes(b.id)))
  // Mientras no se escriban, la gira va del primer concierto elegido al último.
  const value = { ...draft, startDate: draft.startDate || (legs[0]?.showDate ?? ""), endDate: draft.endDate || (legs.at(-1)?.showDate ?? "") }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    await submit(async () => {
      const tour = await createTour({ artistId, ...value, name: value.name.trim(), notes: orNull(value.notes), legs })
      router.push(`/promoter/tours/${tour.id}?tab=grupo`)
    }, "No se pudo crear la gira")
  }

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/tours" label="Giras" />
      <EditorialPageTitle eyebrow="Panel de promotora" title="Nueva gira" description="Elige el artista y sus fechas. El grupo, los viajes y los hoteles vienen después." />

      {loadError && <EmptyBlock title={loadError.message} />}
      {!data && !loadError && <SkeletonBlock className="h-64" />}
      {data && data.artists.length === 0 && (
        <EmptyBlock title="Antes hace falta un artista" description="Una gira es de un artista de tu cartera." action={{ label: "+ Nuevo artista", href: "/promoter/artists/new" }} />
      )}
      {data && data.artists.length > 0 && (
        <form onSubmit={save} className="max-w-2xl space-y-6">
          <Field label="Artista">
            <select required value={artistId} onChange={(e) => { setArtistId(e.target.value); setSelected([]) }} className={FIELD}>
              <option value="">Elige un artista</option>
              {data.artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          {artistId && (
            <div role="group" aria-label="Fechas de la gira">
              <p className="mb-1 text-sm font-semibold text-black">Fechas de la gira</p>
              <p className="mb-2 text-sm text-black/65">
                Salen de sus <Link href="/promoter/bookings" className="font-semibold text-black underline underline-offset-4">reservas de fecha</Link>. Puedes añadirlas más tarde.
              </p>
              <BookingPicker
                bookings={bookings}
                selected={new Set(selected)}
                onToggle={(id) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))}
              />
            </div>
          )}
          <TourFields value={value} onChange={(change) => setDraft((prev) => ({ ...prev, ...change }))} />
          <FormFooter busy={busy} error={error} label="Crear gira" onCancel={() => router.push("/promoter/tours")} />
        </form>
      )}
    </PromoterPage>
  )
}
