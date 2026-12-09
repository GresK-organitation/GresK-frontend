import { PromoterShell } from "@/components/promoter/promoter-shell"

export default function PromoterLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <PromoterShell>{children}</PromoterShell>
}
