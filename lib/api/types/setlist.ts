export interface SetlistSong {
  songId:               string
  artist:               string
  track:                string
  spotifyTrackId:       string | null
  proposedBy:           string
  upvotes:              number
  upvotedByCurrentUser: boolean
}

export interface SetlistResponse {
  eventId: string
  status:  "DRAFT" | "CONFIRMED"
  songs:   SetlistSong[]
}

export interface ProposeSongPayload {
  artist:         string
  track:          string
  spotifyTrackId?: string
}
