import Link from "next/link"
import { LandingFooter } from "@/components/landing/landing-footer"

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA] font-sans text-black">
      <header className="border-b-2 border-black">
        <div className="mx-auto flex w-full max-w-[1200px] items-center px-6 py-4">
          <Link href="/" className="inline-flex min-h-11 items-center text-2xl font-black tracking-[-0.04em]">GresK</Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[820px] flex-1 px-6 pb-24 pt-14">{children}</main>
      <LandingFooter />
    </div>
  )
}
