import type { Metadata } from "next"
import { PageNotFound } from "@/components/ui/page-states"

export const metadata: Metadata = { title: "Página no encontrada · GresK" }

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#F4F1EA] px-4 py-24 md:px-8">
      <div className="mx-auto max-w-4xl">
        <PageNotFound exit={{ label: "Ir al inicio", href: "/" }} />
      </div>
    </main>
  )
}
