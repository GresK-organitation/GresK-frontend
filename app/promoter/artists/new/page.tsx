"use client"

import { ArtistForm } from "@/components/promoter/artists/new/artist-form"
import { EMPTY_DRAFT } from "@/components/promoter/artists/new/draft"
import { EditorialBackLink, EditorialPageTitle, PromoterPage } from "@/components/ui/editorial"
import { createArtist } from "@/lib/api/artist"

export default function NewArtistPage() {
  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/artists" label="ARTISTAS" />
      <EditorialPageTitle
        eyebrow="Panel de promotora"
        title="Nuevo artista"
        description="Rellena cada apartado y guarda el artista cuando lo tengas completo."
      />
      <ArtistForm initial={EMPTY_DRAFT} save={createArtist} submitLabel="Guardar artista" />
    </PromoterPage>
  )
}
