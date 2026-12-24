import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { PlayerProvider } from "@/lib/player-context";
import { MiniPlayer } from "@/components/fan/player/mini-player";
import { MobileTabBar } from "@/components/navigation/mobile-tab-bar";
import { TicketPill } from "@/components/fan/tickets/ticket-pill";
import { EditorialToaster } from "@/components/ui/editorial-toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});


export const metadata: Metadata = {
  title: "GresK",
  description: "Descubre eventos y música cerca de ti",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`light ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
          <AuthProvider>
            <PlayerProvider>
              {children}
              <MiniPlayer />
              <TicketPill />
              <MobileTabBar />
              <EditorialToaster />
            </PlayerProvider>
          </AuthProvider>
        </body>
    </html>
  );
}
