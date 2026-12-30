export interface MusicDnaDimension {
  score: number   // 0-10
  label: string
}

/**
 * INSUFFICIENT (<3 eventos documentados): no mostrar el radar como perfil
 * confiable — usar el estado "ADN en formación" con ejes atenuados.
 * EMERGING (3-9) | ESTABLISHED (≥10).
 */
export type DataSufficiency = "INSUFFICIENT" | "EMERGING" | "ESTABLISHED"

export interface UserMusicDnaResponse {
  userId:          string
  intensidad:      MusicDnaDimension   // "Ritmo de vida"
  diversidad:      MusicDnaDimension   // "Amplitud musical"
  criticidad:      MusicDnaDimension   // "Voz propia"
  localismo:       MusicDnaDimension   // "Raíces"
  antiguedad:      MusicDnaDimension   // "Trayectoria"
  autenticidad:    MusicDnaDimension   // "Huella real"
  summaryPhrase:   string
  calculatedAt:    string   // ISO instant
  dataSufficiency: DataSufficiency
}

export type DimensionKey =
  | "intensidad"
  | "diversidad"
  | "criticidad"
  | "localismo"
  | "antiguedad"
  | "autenticidad"

export interface MusicDnaCardResponse {
  shareToken: string
  imageUrl:   string   // PNG lista para descargar/compartir
  shareUrl:   string   // página pública /adn-musical/{shareToken}
}

export interface PublicMusicDnaCardResponse {
  imageUrl:      string
  summaryPhrase: string
}

export type MusicDnaShareChannel = "instagram_stories" | "whatsapp" | "native_share" | "generic"

export type UpperDimensionKey =
  | "INTENSIDAD"
  | "DIVERSIDAD"
  | "CRITICIDAD"
  | "LOCALISMO"
  | "ANTIGUEDAD"
  | "AUTENTICIDAD"

export interface EventMusicDnaInsightsResponse {
  sufficientData: boolean
  sampleSize: number
  /** Vacío cuando sufficientData es false: el mínimo de asistentes lo decide el backend. */
  averageScores: Partial<Record<UpperDimensionKey, number>>
}
