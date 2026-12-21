import { authedFetch, apiError } from "./client"

/** Cómo se presenta un artista en Explora. Lo edita su promotora; es información pública. */
export interface ArtistExploreProfile {
  visible: boolean
  city: string | null
  styleTags: string[]
  soundsLike: string[]
}

export async function getExploreProfile(artistId: string): Promise<ArtistExploreProfile> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/explore-profile`)
  if (!res.ok) {
    throw await apiError(res, "No se pudo cargar el perfil de Explora")
  }
  return res.json()
}

export async function saveExploreProfile(
  artistId: string,
  profile: ArtistExploreProfile,
): Promise<ArtistExploreProfile> {
  const res = await authedFetch(`/api/v1/artists/${artistId}/explore-profile`, {
    method: "PUT",
    body: JSON.stringify(profile),
  })
  if (!res.ok) {
    throw await apiError(res, "No se pudo guardar el perfil de Explora")
  }
  return res.json()
}
