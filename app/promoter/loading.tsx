import { PromoterPage, SkeletonBlock } from "@/components/ui/editorial"

export default function Loading() {
  return (
    <PromoterPage>
      <div role="status" aria-label="Cargando" className="flex flex-col gap-4">
        <SkeletonBlock className="h-14" />
        <SkeletonBlock className="h-40" />
        <SkeletonBlock className="h-64" />
      </div>
    </PromoterPage>
  )
}
