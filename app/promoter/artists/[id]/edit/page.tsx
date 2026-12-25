"use client"

import { useParams } from "next/navigation"
import { ArtistForm } from "@/components/promoter/artists/new/artist-form"
import { toDraft } from "@/components/promoter/artists/new/draft"
import { EditorialBackLink, EditorialPageTitle, EmptyBlock, PromoterPage, SkeletonBlock } from "@/components/ui/editorial"
import { useLoad } from "@/hooks/use-load"
import { getArtist, updateArtist } from "@/lib/api/artist"

export default function EditArtistPage() {
  const { id } = useParams<{ id: string }>()
  const { data: artist, loading } = useLoad(id, () => getArtist(id))

  return (
    <PromoterPage>
      <EditorialBackLink href="/promoter/artists" label="ARTISTAS" />
      <EditorialPageTitle
        eyebrow="Editar artista"
        title={artist?.name ?? "Artista"}
        description="Cambia lo que necesites y guarda. Tus conciertos, contratos y materiales con el artista no se tocan."
      />
      {loading && <SkeletonBlock className="h-96" />}
      {!loading && !artist && <EmptyBlock title="No se ha podido cargar el artista" />}
      {artist && (
        <ArtistForm key={id} initial={toDraft(artist)} save={(draft) => updateArtist(id, draft)} submitLabel="Guardar cambios" />
      )}
    </PromoterPage>
  )
}
