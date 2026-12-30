import type { MetadataRoute } from "next"

/** Instalar GresK en el móvil: abre directamente Explora, que no pide sesión. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "GresK",
    short_name: "GresK",
    description: "Conciertos cerca de ti, tus entradas y tu historial.",
    lang: "es",
    start_url: "/explora",
    scope: "/",
    display: "standalone",
    background_color: "#F4F1EA",
    theme_color: "#000000",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
