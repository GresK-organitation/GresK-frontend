export interface DashboardEvent {
  id:       string
  title:    string
  location: string   // nombre de la sala
  date:     string   // "2026-05-29" (ISO local date)
  time:     string   // "22:00"
  imageUrl: string
  category: string   // género (ej. "INDIE")
  price:    string   // "195.00"
}

export interface DashboardMusic {
  trackName:     string
  artistName:    string
  spotifyUrl:    string
  imageUrl:      string
  genre:         string
  label?:        string   // PLAYING_THIS_WEEK | NEW_RELEASE | TRENDING_THIS_WEEK | NUEVO_ARTISTA
  isGresKArtist?: boolean
}

export interface UserDashboardResponse {
  userId:      string
  name:        string
  tier:        string          // "FREE" | "PREMIUM"
  points:      number
  avatarUrl:   string | null
  musicGenres: string[]
  events:      DashboardEvent[]
  music:       DashboardMusic[]
  isPrivate?:  boolean         // no confirmado en el contrato del dashboard — ver PUT /users/me/privacy
}

export interface UpdateUserProfilePayload {
  name:        string
  description: string
  city:        string
  musicGenres: string[]
}
