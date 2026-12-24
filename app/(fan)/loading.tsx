import { EditorialShell, SkeletonBlock } from "@/components/ui/editorial"

export default function Loading() {
  return (
    <EditorialShell>
      <div role="status" aria-label="Cargando" className="flex flex-col gap-4">
        <SkeletonBlock className="h-12" />
        <SkeletonBlock className="h-64" />
        <SkeletonBlock className="h-40" />
      </div>
    </EditorialShell>
  )
}
