import type { MetadataRoute } from "next"
import { LANDING_ONLY, SITE_URL } from "@/lib/site"

/** Páginas públicas y estables. Las fichas de conciertos y artistas se descubren desde ellas. */
const PAGES: [path: string, priority: number][] = [
  ["/", 1],
  ["/ca", 1],
  ["/explora", 0.8],
  ["/descubre", 0.8],
  ["/tendencias", 0.6],
  ["/registro", 0.5],
  ["/trabaja-con-nosotros", 0.5],
  ["/aviso-legal", 0.1],
  ["/privacidad", 0.1],
  ["/cookies", 0.1],
]

const LANDING_PAGES = ["/", "/ca", "/aviso-legal", "/privacidad", "/cookies"]

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = LANDING_ONLY ? PAGES.filter(([path]) => LANDING_PAGES.includes(path)) : PAGES
  return pages.map(([path, priority]) => ({ url: new URL(path, SITE_URL).href, priority }))
}
