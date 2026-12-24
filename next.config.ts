import type { NextConfig } from "next"

/** Direcciones que cambiaron de sitio y siguen en enlaces guardados. */
const MOVED: [from: string, to: string][] = [
  ["/dashboard/admin", "/admin/dashboard"],
  ["/dashboard/promoter", "/promoter"],
  ["/dashboard/user", "/feed"],
  ["/discover", "/descubre"],
  ["/radar", "/my-tickets"],
  ["/tickets/:id", "/my-tickets/:id"],
  ["/my-events/recap/:eventId", "/events/:eventId"],
  ["/perfil/adn", "/perfil?tab=adn"],
  ["/perfil/pasaporte", "/perfil?tab=pasaporte"],
  ["/promoter/events", "/promoter/productions"],
  ["/promoter/shows", "/promoter/productions"],
]

const nextConfig: NextConfig = {
  redirects: async () => MOVED.map(([source, destination]) => ({ source, destination, permanent: true })),
  // Servidor autocontenido en .next/standalone (lo usa el Dockerfile)
  output: "standalone",
  typescript: {
    // TODO Fase 19: quitar
    ignoreBuildErrors: true,
  },
  images: {
    // Con `unoptimized` el navegador pide cada imagen a su origen; remotePatterns
    // solo se aplica si algún día se activa el optimizador de Next.
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      // Portadas y fotos de artistas que devuelve la API de Spotify
      { protocol: "https", hostname: "i.scdn.co" },
      { protocol: "http", hostname: "localhost", port: "8080", pathname: "/**" },
    ],
  },
}

export default nextConfig
