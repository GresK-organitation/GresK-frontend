import { PromoterShell } from "@/components/promoter/promoter-shell"

export const dynamic = "force-dynamic"

export default function PromoterLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <PromoterShell>{children}</PromoterShell>
}
