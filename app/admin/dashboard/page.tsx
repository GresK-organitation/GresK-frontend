"use client"

import { useState } from "react"
import { JournalReports } from "@/components/admin/journal-reports"
import { MediaTab } from "@/components/admin/media-tab"
import { PromotersTab } from "@/components/admin/promoters-tab"
import { StampsTab } from "@/components/admin/stamps-tab"
import { TastemakersTab } from "@/components/admin/tastemakers-tab"
import { UsersTab } from "@/components/admin/users-tab"
import { Navbar } from "@/components/navigation/navbar"

const TABS = [
  { id: "promoters", label: "Promotoras" },
  { id: "users", label: "Usuarios" },
  { id: "medios", label: "Medios" },
  { id: "sellos", label: "Sellos" },
  { id: "creadores", label: "Creadores" },
  { id: "reportes", label: "Reportes" },
] as const

export default function AdminDashboardPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("promoters")

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 md:px-8 pt-24 pb-16">
        <div className="mb-8">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Panel de control</p>
          <h1 className="text-3xl font-black mt-1">Admin</h1>
        </div>

        <div className="flex gap-1 mb-8 rounded-full border border-gray-200 bg-gray-50 p-1 w-fit">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${
                tab === id ? "bg-black text-white" : "text-gray-500 hover:text-black"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <PromotersTab active={tab === "promoters"} />
        <UsersTab active={tab === "users"} />
        <MediaTab active={tab === "medios"} />
        <TastemakersTab active={tab === "creadores"} />
        <StampsTab active={tab === "sellos"} />
        {tab === "reportes" && <JournalReports />}
      </main>
    </div>
  )
}
