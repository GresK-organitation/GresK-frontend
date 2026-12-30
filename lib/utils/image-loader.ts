"use client"

/** Segmento de transformaciones de Cloudinary: `c_fill,w_900`, `r_max`, `ar_1:1,c_crop`… */
const TRANSFORMS = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)((?:(?:ar|b|bo|c|co|dpr|e|f|fl|g|h|q|r|w)_[^/]+\/)*)([^?#]+)$/

/** Capturas de la landing: ya preparadas a estos anchos por `npm run landing:images`. */
const LANDING_WIDTHS = [640, 1080, 1920]

/**
 * Tamaños de `next/image`: Cloudinary entrega cada foto al ancho que pide la pantalla, sin pasar por el servidor
 * de Next. Se añade como último paso, así que el recorte que ya traiga la dirección no cambia.
 *
 * El resto de orígenes (Spotify…) no redimensiona: se pide el original y el ancho va en el fragmento,
 * que no viaja en la petición.
 */
export default function imageLoader({ src, width }: { src: string; width: number }): string {
  if (src.startsWith("/landing/")) {
    return src.replace(/\.webp$/, `-${LANDING_WIDTHS.find((w) => w >= width) ?? 1920}.webp`)
  }
  const match = src.match(TRANSFORMS)
  if (!match || match[3].startsWith("s--")) return `${src}#w=${width}`
  const [, base, transforms, id] = match
  return `${base}${transforms}c_limit,w_${width},q_auto,f_auto/${id}`
}
