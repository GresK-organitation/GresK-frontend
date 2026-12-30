import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { preconnect } from "react-dom"
import "./globals.css"
import { EditorialToaster } from "@/components/ui/editorial-toaster"
import { AuthProvider } from "@/lib/auth-context"
import { API_BASE_URL } from "@/lib/api/session"
import { LANDING_ONLY, SITE_URL } from "@/lib/site"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

const DESCRIPTION = "Descubre conciertos cerca de ti, compra tu entrada y guarda lo que has vivido."

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  title: { default: "GresK", template: "%s · GresK" },
  description: DESCRIPTION,
  applicationName: "GresK",
  appleWebApp: { capable: true, title: "GresK" },
  // La imagen la pone app/opengraph-image.png.
  openGraph: { siteName: "GresK", locale: "es_ES", type: "website", title: "GresK", description: DESCRIPTION },
  twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = { themeColor: "#000000" }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Casi todas las pantallas empiezan por la API: la conexión se abre a la vez que baja el JavaScript.
  // Son dos, porque el navegador no comparte la que lleva la cookie de sesión con las demás.
  if (!LANDING_ONLY) {
    preconnect(API_BASE_URL, { crossOrigin: "use-credentials" })
    preconnect(API_BASE_URL, { crossOrigin: "anonymous" })
  }
  return (
    <html lang="es" className={`light ${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <AuthProvider>
          {children}
          <EditorialToaster />
        </AuthProvider>
      </body>
    </html>
  )
}
