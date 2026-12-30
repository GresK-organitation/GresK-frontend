import type { Viewport } from "next"
import { ServiceWorker } from "@/components/fan/service-worker"
import { MiniPlayer } from "@/components/fan/player/mini-player"
import { TicketPill } from "@/components/fan/tickets/ticket-pill"
import { BackToPanel } from "@/components/navigation/back-to-panel"
import { MobileTabBar } from "@/components/navigation/mobile-tab-bar"
import { ModalA11y } from "@/components/ui/modal-a11y"
import { PlayerProvider } from "@/lib/player-context"

/** Como no hay barra superior, la del sistema toma el color de la página. `cover` deja que las pestañas lleguen al borde inferior. */
export const viewport: Viewport = { themeColor: "#F4F1EA", viewportFit: "cover" }

/** Lo que acompaña al fan por toda la app: reproductor, entrada del día y pestañas. */
export default function FanLayout({ children }: { children: React.ReactNode }) {
  return (
    <PlayerProvider>
      <BackToPanel />
      {children}
      <MiniPlayer />
      <TicketPill />
      <MobileTabBar />
      <ModalA11y />
      <ServiceWorker />
    </PlayerProvider>
  )
}
