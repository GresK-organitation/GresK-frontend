"use client"

import { PromoterPage } from "@/components/ui/editorial"
import { PageError, type ErrorPageProps } from "@/components/ui/page-states"

export default function Error(props: ErrorPageProps) {
  return (
    <PromoterPage>
      <PageError {...props} exit={{ label: "Volver al panel", href: "/promoter" }} />
    </PromoterPage>
  )
}
