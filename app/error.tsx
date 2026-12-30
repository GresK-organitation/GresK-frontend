"use client"

import { PageError, type ErrorPageProps } from "@/components/ui/page-states"

export default function Error(props: ErrorPageProps) {
  return (
    <main className="min-h-screen bg-[#F4F1EA] px-4 py-24 md:px-8">
      <div className="mx-auto max-w-4xl">
        <PageError {...props} exit={{ label: "Ir al inicio", href: "/" }} />
      </div>
    </main>
  )
}
