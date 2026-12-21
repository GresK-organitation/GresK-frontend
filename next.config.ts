import type { NextConfig } from "next"

const nextConfig: NextConfig = {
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
