"use client"

import Link from "next/link"
import { Plus } from "lucide-react"
import { ArtistsSection } from "@/components/promoter/artists/artists-section"
import { EDITORIAL_BTN_INVERSE, EditorialPageTitle, PromoterPage } from "@/components/ui/editorial"

export default function ArtistsPage() {
  return (
    <PromoterPage>
      <EditorialPageTitle
        eyebrow="Panel de promotora"
        title="Artistas"
        brand={false}
        action={
          <Link
            href="/promoter/artists/new"
            className={`${EDITORIAL_BTN_INVERSE} shrink-0 self-start px-3 py-2 sm:self-end`}
          >
            <Plus className="h-3.5 w-3.5" />
            Nuevo artista
          </Link>
        }
      />

      <ArtistsSection />
    </PromoterPage>
  )
}
