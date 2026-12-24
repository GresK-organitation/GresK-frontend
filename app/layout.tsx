import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { EditorialToaster } from "@/components/ui/editorial-toaster"
import { AuthProvider } from "@/lib/auth-context"
import { SITE_URL } from "@/lib/site"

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
