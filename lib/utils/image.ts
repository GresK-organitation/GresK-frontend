const CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD ?? "dzfgoh6hu"
const CLOUDINARY_PUBLIC_ID = /((?:events|artists|promoters|users|journal)\/[^?#]+)$/

/** La que manda el backend cuando algo no tiene foto (`gresk.images.default-url`). */
const DEFAULT_IMAGE = "/images/sin-foto.png"

interface PhotoOptions {
  w?: number
  /** Proporción de recorte, p. ej. "4:5", "16:9", "1:1". */
  ar?: string
}

/**
 * Normaliza lo que devuelve la API a una URL de foto limpia: la API mezcla identificadores
 * de Cloudinary ("events/covers/x", "/events/covers/x"), URLs con recorte circular y outline
 * pensadas para avatares, y URLs externas (Spotify). Todo lo de Cloudinary se rehace con
 * un recorte rectangular; lo externo se devuelve tal cual. `null` si no hay foto, para que cada pieza ponga
 * sus iniciales.
 */
export function photoUrl(ref: string | null | undefined, { w = 900, ar }: PhotoOptions = {}): string | null {
  if (!ref || ref.endsWith(DEFAULT_IMAGE)) return null

  let publicId: string
  if (ref.includes("res.cloudinary.com")) {
    const match = ref.match(CLOUDINARY_PUBLIC_ID)
    if (!match) return ref
    publicId = match[1]
  } else if (/^https?:\/\//.test(ref)) {
    return ref
  } else {
    publicId = ref.replace(/^\/+/, "")
  }

  const transform = ["c_fill", "g_auto", "q_auto", "f_auto", `w_${w}`, ...(ar ? [`ar_${ar}`] : [])].join(",")
  return `https://res.cloudinary.com/${CLOUD}/image/upload/${transform}/${publicId}`
}
