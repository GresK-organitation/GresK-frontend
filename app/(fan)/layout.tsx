import { ServiceWorker } from "@/components/fan/service-worker"
import { MiniPlayer } from "@/components/fan/player/mini-player"
import { TicketPill } from "@/components/fan/tickets/ticket-pill"
import { MobileTabBar } from "@/components/navigation/mobile-tab-bar"
import { PlayerProvider } from "@/lib/player-context"

/** Lo que acompaña al fan por toda la app: reproductor, entrada del día y pestañas. */
export default function FanLayout({ children }: { children: React.ReactNode }) {
  return (
    <PlayerProvider>
      {children}
      <MiniPlayer />
      <TicketPill />
      <MobileTabBar />
      <ServiceWorker />
    </PlayerProvider>
  )
}
