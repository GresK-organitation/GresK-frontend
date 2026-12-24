import { Navbar } from "@/components/navigation/navbar"
import { InicioView } from "@/components/fan/inicio/inicio-view"

// Brutalismo Editorial / Digital Swiss Style — contenido de Inicio únicamente;
// Navbar y MobileTabBar (globales, compartidos con el resto de la app) no cambian.

export default function FeedPage() {
  return (
    <div className="min-h-screen bg-[#F4F1EA]">
      <Navbar />

      <main className="mx-auto max-w-md px-4 pb-32 pt-20 md:px-8">
        <InicioView />
      </main>
    </div>
  )
}
