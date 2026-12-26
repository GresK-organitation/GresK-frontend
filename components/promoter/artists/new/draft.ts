import type { SavedArtist } from "@/lib/api/types/artist"

export interface ArtistDraft {
  name: string
  origin: string
  genres: string[]       // enum values: "ROCK", "INDIE", …
  bio: string
  status: string
  fee: string
  contact: string
  socialSpotify: string
  socialInstagram: string
  followers: string
  imageFile: File | null
  imagePreview: string | null
  /** La foto que ya tiene guardada, al editar. */
  savedPhoto: string | null
  tags: string[]
  spotifyArtistId: string
  spotifyName: string
  spotifyImageUrl: string
  spotifyGenres: string[]
}

export const EMPTY_DRAFT: ArtistDraft = {
  name: "",
  origin: "",
  genres: [],
  bio: "",
  status: "available",
  fee: "",
  contact: "",
  socialSpotify: "",
  socialInstagram: "",
  followers: "",
  imageFile: null,
  imagePreview: null,
  savedPhoto: null,
  tags: [],
  spotifyArtistId: "",
  spotifyName: "",
  spotifyImageUrl: "",
  spotifyGenres: [],
}

export type UpdateDraft = <K extends keyof ArtistDraft>(key: K, value: ArtistDraft[K]) => void

/** La ficha guardada, lista para editarla. */
export function toDraft({ photoUrl, ...saved }: SavedArtist): ArtistDraft {
  return { ...saved, imageFile: null, imagePreview: photoUrl ?? (saved.spotifyImageUrl || null), savedPhoto: photoUrl }
}
