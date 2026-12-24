import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/site"

/** Páginas públicas y estables. Las fichas de conciertos y artistas se descubren desde ellas. */
const PAGES: [path: string, priority: number][] = [
  ["/", 1],
  ["/explora", 0.8],
  ["/descubre", 0.8],
  ["/tendencias", 0.6],
  ["/registro", 0.5],
  ["/trabaja-con-nosotros", 0.5],
  ["/aviso-legal", 0.1],
  ["/privacidad", 0.1],
  ["/cookies", 0.1],
]

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map(([path, priority]) => ({ url: new URL(path, SITE_URL).href, priority }))
}
