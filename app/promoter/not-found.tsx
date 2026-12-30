import { PromoterPage } from "@/components/ui/editorial"
import { PageNotFound } from "@/components/ui/page-states"

export default function NotFound() {
  return (
    <PromoterPage>
      <PageNotFound exit={{ label: "Volver al panel", href: "/promoter" }} />
    </PromoterPage>
  )
}
