"use client"

import { Navbar } from "@/components/navigation/navbar"
import { GlobalSearch } from "@/components/fan/search/global-search"

export default function BuscarPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 pb-32 pt-24 md:px-8 md:pb-16">
        <div className="mb-6">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Buscar</p>
          <h1 className="mt-1 text-3xl font-black md:text-4xl">Artistas, conciertos y personas</h1>
        </div>
        <GlobalSearch />
      </main>
    </div>
  )
}
