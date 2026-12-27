import type { NextConfig } from "next"
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants"
import { securityHeaders } from "./lib/security-headers"
import { version } from "./package.json"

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

/** Con NEXT_PUBLIC_LANDING_ONLY=true, todo lo que no sea la landing, las encuestas, lo legal o un fichero vuelve a la portada. */
const LANDING_ONLY = process.env.NEXT_PUBLIC_LANDING_ONLY === "true"
const CLOSED = "/:path((?!_next/|api/landing-survey$|ca$|aviso-legal$|privacidad$|cookies$|.*\\.[a-z0-9]+$).+)"

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // AGENTS.md se escribe a mano: `next dev` no debe modificarlo.
  agentRules: false,
  redirects: async () =>
    LANDING_ONLY
      ? [{ source: CLOSED, destination: "/", permanent: false }]
      : MOVED.map(([source, destination]) => ({ source, destination, permanent: true })),
  // La versión que acompaña a cada error en Sentry.
  env: { NEXT_PUBLIC_APP_VERSION: version },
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

/** La dirección del backend queda fijada al compilar: sin ella saldría una web que no puede cargar nada. */
export default function config(phase: string): NextConfig {
  const needsApi = !LANDING_ONLY && (phase === PHASE_PRODUCTION_BUILD || phase === PHASE_DEVELOPMENT_SERVER)
  if (needsApi && !process.env.NEXT_PUBLIC_API_URL) {
    throw new Error("Falta NEXT_PUBLIC_API_URL, la URL del backend. Mira .env.example.")
  }
  if (phase === PHASE_PRODUCTION_BUILD && !process.env.NEXT_PUBLIC_SITE_URL) {
    console.warn("Falta NEXT_PUBLIC_SITE_URL: el sitemap y la imagen al compartir apuntarán a localhost.")
  }
  const headers = securityHeaders(process.env, phase === PHASE_DEVELOPMENT_SERVER)
  return { ...nextConfig, headers: async () => [{ source: "/:path*", headers }] }
}
