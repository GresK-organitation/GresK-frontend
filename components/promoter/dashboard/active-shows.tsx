"use client"

import { ActiveShowCard, NextShowCard } from "@/components/promoter/next-show-card"
import { ShowTimeline } from "@/components/promoter/dashboard/show-timeline"
import { type HealthItem } from "@/lib/promoter/show-health"
import { EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import type { DashboardData } from "@/hooks/use-dashboard-data"

/** El próximo show en grande y los dos siguientes debajo, con su semáforo y la línea de tiempo. */
export function ActiveShows({ shows, events, healthByShow, now }: {
  shows: DashboardData["shows"]
  events: DashboardData["events"]
  healthByShow: Record<string, HealthItem[]>
  now: number
}) {
  if (shows === null) return <SkeletonBlock className="h-48" />
  const [nextShow, ...otherShows] = shows
  if (!nextShow) {
    return (
      <EmptyBlock
        title="Sin shows activos"
        description="Cuando confirmes o abras ventas de un show aparecerá aquí."
        action={{ label: "Crear producción", href: "/promoter/new-event?new=1" }}
      />
    )
  }
  const eventOf = (showId: string) => events?.find((e) => e.showId === showId) ?? null

  return (
    <>
      {/* 1 arriba y 2 abajo, sin separación y con las filas a la misma altura; en móvil, carrusel horizontal. */}
      <div className="flex snap-x snap-mandatory overflow-x-auto sm:grid sm:auto-rows-fr sm:grid-cols-2 sm:overflow-visible">
        <NextShowCard
          show={nextShow}
          event={eventOf(nextShow.id)}
          pendingRider={null}
          health={healthByShow[nextShow.id]}
          className="min-w-[85%] snap-start sm:col-span-2 sm:min-w-0"
        />
        {otherShows.slice(0, 2).map((sh, i) => (
          <div
            key={sh.id}
            className={`-ml-px min-w-[85%] snap-start sm:ml-0 sm:-mt-px sm:min-w-0 ${i === 1 ? "sm:-ml-px" : ""} ${
              otherShows.length === 1 ? "sm:col-span-2" : ""
            }`}
          >
            <ActiveShowCard show={sh} event={eventOf(sh.id)} health={healthByShow[sh.id]} />
          </div>
        ))}
      </div>
      <ShowTimeline shows={shows} now={now} />
    </>
  )
}
