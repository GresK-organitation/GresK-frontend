"use client"

import { useState } from "react"
import type { TravelPartyMember } from "@/lib/api/types/logistics"
import { ROLE_LABELS, ROOMS, type TourPlan } from "@/lib/promoter/tours"
import { EDITORIAL_BTN, EDITORIAL_BTN_INVERSE, EDITORIAL_CARD, editorialStatusBadge } from "@/components/ui/editorial"
import { AddPeople } from "./add-people"
import { MemberForm } from "./member-form"
import { TabHead } from "./parts"

/** Quién va de gira. De las necesidades solo se ve cuántas hay: el detalle, al abrir a la persona. */
export function PartyTab({ plan, onChanged }: { plan: TourPlan; onChanged: () => void }) {
  const { tour, members } = plan
  const [open, setOpen] = useState<"add" | TravelPartyMember | null>(null)
  const saved = () => { setOpen(null); onChanged() }
  const name = (id: string | null) => members.find((m) => m.id === id)?.displayName

  return (
    <section>
      <TabHead title="Grupo de viaje" description="Músicos y equipo que van de gira, qué necesitan y con quién prefieren dormir.">
        <button type="button" onClick={() => setOpen("add")} className={EDITORIAL_BTN_INVERSE}>+ Añadir personas</button>
      </TabHead>

      {members.length === 0 ? (
        <p className={`p-6 text-sm text-black/80 ${EDITORIAL_CARD}`}>Todavía no va nadie. Añade a los músicos del artista y a tu equipo.</p>
      ) : (
        <ul className={`divide-y divide-black/15 ${EDITORIAL_CARD}`}>
          {members.map((m) => {
            const { preferredRoomType, preferredRoommateId } = m.roomingPreference
            const details = [
              ROLE_LABELS[m.role],
              preferredRoomType && `prefiere ${ROOMS[preferredRoomType].label.toLowerCase()}`,
              name(preferredRoommateId) && `con ${name(preferredRoommateId)}`,
            ].filter(Boolean)
            return (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-black">{m.displayName}</p>
                  <p className="text-sm text-black/70">{details.join(" · ")}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {m.needs.length > 0 && <span className={editorialStatusBadge("info")}>{m.needs.length === 1 ? "1 necesidad" : `${m.needs.length} necesidades`}</span>}
                  {!m.active && <span className={editorialStatusBadge("neutral")}>No viaja</span>}
                  <button type="button" onClick={() => setOpen(m)} aria-label={`Abrir a ${m.displayName}`} className={EDITORIAL_BTN}>Abrir</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {open === "add" && <AddPeople tour={tour} members={members} onClose={() => setOpen(null)} onSaved={saved} />}
      {open && open !== "add" && <MemberForm tourId={tour.id} member={open} members={members} onClose={() => setOpen(null)} onSaved={saved} />}
    </section>
  )
}
