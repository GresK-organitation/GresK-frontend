import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/site"

// Fuera de los buscadores: lo que pide sesión y la API. Los contratos y riders compartidos no van aquí
// porque llevan su propio `noindex`, que el buscador solo ve si puede entrar.
const PRIVATE = ["/admin", "/api/", "/buscar", "/feed", "/journal", "/lists", "/my-events", "/my-tickets", "/perfil", "/promoter"]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE },
    sitemap: new URL("/sitemap.xml", SITE_URL).href,
  }
}
