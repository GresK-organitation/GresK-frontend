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
  images: {
    loader: "custom",
    loaderFile: "./lib/utils/image-loader.ts",
    // Cada ancho es una transformación más en Cloudinary: con estos basta para miniaturas, móvil y escritorio.
    imageSizes: [96, 160, 320],
    deviceSizes: [640, 1080, 1920],
  },
}

export default nextConfig
