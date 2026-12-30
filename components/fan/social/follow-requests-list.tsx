"use client"

import { useEffect, useState } from "react"
import { Check, X } from "lucide-react"
import { getFollowRequests, acceptFollowRequest, rejectFollowRequest } from "@/lib/api/social"
import type { FollowRequest } from "@/lib/api/types/social"
import { EmptyBlock, SkeletonBlock } from "@/components/ui/editorial"
import { UserRow } from "@/components/fan/social/user-row"
import { errorMessage, toast } from "@/lib/toast"

export function FollowRequestsList() {
  const [requests, setRequests] = useState<FollowRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [pendingAction, setPendingAction] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getFollowRequests()
      .then((res) => {
        if (!cancelled) setRequests(res.content)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleAccept(requesterId: string) {
    setPendingAction(requesterId)
    try {
      await acceptFollowRequest(requesterId)
      setRequests((prev) => prev.filter((r) => r.requester.id !== requesterId))
    } catch (err) {
      toast.error(errorMessage(err, "No se pudo aceptar la solicitud"))
    } finally {
      setPendingAction(null)
    }
  }

  async function handleReject(requesterId: string) {
    setPendingAction(requesterId)
    try {
      await rejectFollowRequest(requesterId)
      setRequests((prev) => prev.filter((r) => r.requester.id !== requesterId))
    } catch (err) {
      toast.error(errorMessage(err, "No se pudo rechazar la solicitud"))
    } finally {
      setPendingAction(null)
    }
  }

  if (loading) {
    return <SkeletonBlock className="h-16" />
  }

  if (requests.length === 0) {
    return <EmptyBlock title="Sin solicitudes" description="No tienes solicitudes de seguimiento pendientes." />
  }

  return (
    <div className="space-y-2">
      {requests.map((r) => (
        <UserRow
          key={r.requester.id}
          user={r.requester}
          action={
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleReject(r.requester.id)}
                disabled={pendingAction === r.requester.id}
                aria-label="Rechazar"
                className="flex h-8 w-8 items-center justify-center border border-black bg-white text-black transition-colors hover:bg-black hover:text-white disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => handleAccept(r.requester.id)}
                disabled={pendingAction === r.requester.id}
                aria-label="Aceptar"
                className="flex h-8 w-8 items-center justify-center border border-black bg-black text-white transition-colors hover:bg-[#FF3B00] hover:text-black disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>
          }
        />
      ))}
    </div>
  )
}
