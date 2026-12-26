"use client"

import { useState } from "react"
import Link from "next/link"
import { getBandMembers } from "@/lib/api/artist"
import { getCrew } from "@/lib/api/logistics"
import type { PersonType, TourResponse, TravelPartyMember, TravelRole } from "@/lib/api/types/logistics"
import { useLoad } from "@/hooks/use-load"
import { useSubmit } from "@/hooks/use-submit"
import { changeMembers } from "@/lib/promoter/tour-plan"
import { guessRole } from "@/lib/promoter/tours"
import { SkeletonBlock } from "@/components/ui/editorial"
import { Drawer } from "@/components/promoter/show/expenses/parts"
import { CHECKBOX, FormFooter } from "./parts"

interface Candidate { personType: PersonType; personId: string; displayName: string; detail: string | null; role: TravelRole }

async function loadCandidates(artistId: string): Promise<Candidate[]> {
  const [band, crew] = await Promise.all([getBandMembers(artistId), getCrew()])
  return [
    ...band.map((m): Candidate => ({ personType: "BAND_MEMBER", personId: m.id, displayName: m.name, detail: m.roleInBand, role: "MUSICIAN" })),
    ...crew.filter((m) => m.active)
      .map((m): Candidate => ({ personType: "CREW", personId: m.id, displayName: m.name, detail: m.defaultRole, role: guessRole(m.defaultRole) })),
  ]
}

/** Músicos del artista y equipo de la promotora que aún no están en la gira. */
export function AddPeople({ tour, members, onClose, onSaved }: {
  tour: TourResponse
  members: TravelPartyMember[]
  onClose: () => void
  onSaved: () => void
}) {
  const { data, error: loadError } = useLoad(tour.artistId, () => loadCandidates(tour.artistId))
  const [chosen, setChosen] = useState<string[]>([])
  const { busy, error, submit } = useSubmit()
  const candidates = data?.filter((c) => !members.some((m) => m.personType === c.personType && m.personId === c.personId)) ?? []

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const added = candidates.filter((c) => chosen.includes(c.personId)).map(({ personType, personId, displayName, role }) => ({
      personType, personId, displayName, role, needs: [], active: true,
      roomingPreference: { preferredRoomType: null, preferredRoommateId: null, doNotShareWith: [] },
    }))
    if (await submit(() => changeMembers(tour.id, (current) => [...current, ...added]), "No se pudo añadir a las personas")) onSaved()
  }

  const group = (title: string, type: PersonType, empty: React.ReactNode) => {
    const people = candidates.filter((c) => c.personType === type)
    return (
      <fieldset>
        <legend className="mb-2 text-sm font-bold text-black">{title}</legend>
        {people.length === 0 ? <p className="text-sm text-black/70">{empty}</p> : (
          <ul className="divide-y divide-black/15 border border-black bg-white">
            {people.map((c) => (
              <li key={c.personId}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-[#F4F1EA]">
                  <input
                    type="checkbox"
                    checked={chosen.includes(c.personId)}
                    onChange={(e) => setChosen((prev) => (e.target.checked ? [...prev, c.personId] : prev.filter((id) => id !== c.personId)))}
                    className={CHECKBOX}
                  />
                  <span className="text-sm"><span className="font-semibold text-black">{c.displayName}</span>{c.detail && <span className="text-black/65"> · {c.detail}</span>}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>
    )
  }

  return (
    <Drawer title="Añadir personas" onClose={onClose}>
      {loadError && <p role="alert" className="text-sm font-semibold text-[#c42e00]">{loadError.message}</p>}
      {!data && !loadError && <SkeletonBlock className="h-48" />}
      {data && (
        <form onSubmit={save} className="space-y-5">
          {group("Músicos", "BAND_MEMBER", <>No queda nadie por añadir. Los músicos se dan de alta en la ficha del <Link href="/promoter/artists" className="font-semibold text-black underline underline-offset-4">artista</Link>.</>)}
          {group("Equipo", "CREW", <>No queda nadie por añadir. Da de alta a tu gente en <Link href="/promoter/crew" className="font-semibold text-black underline underline-offset-4">Equipo</Link>.</>)}
          <FormFooter busy={busy} error={error} label={chosen.length > 1 ? `Añadir ${chosen.length} personas` : "Añadir"} disabled={chosen.length === 0} onCancel={onClose} />
        </form>
      )}
    </Drawer>
  )
}
