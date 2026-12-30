"use client"

import { useEffect, useState } from "react"
import { getLogo } from "@/lib/api/contract"
import type { ContractLayout } from "@/lib/api/types/contract"

export const DEFAULT_LAYOUT: ContractLayout = {
  title: null, intro: null, footer: null, logoId: null,
  logoPosition: "LEFT", logoSize: "MEDIUM", accentColor: "#000000", pageNumbers: true,
}

export const LOGO_HEIGHT = { SMALL: 32, MEDIUM: 52, LARGE: 80 } as const
export const LOGO_ALIGN = { LEFT: "mr-auto", CENTER: "mx-auto", RIGHT: "ml-auto", NONE: "hidden" } as const

const cache = new Map<string, Promise<string>>()

/** La imagen de un logo guardado, lista para pintarla. */
export function useLogo(logoId: string | null | undefined): string | null {
  const [loaded, setLoaded] = useState<{ id: string; url: string } | null>(null)
  useEffect(() => {
    if (!logoId) return
    let cancelled = false
    const request = cache.get(logoId) ?? getLogo(logoId)
    cache.set(logoId, request)
    request
      .then((url) => { if (!cancelled) setLoaded({ id: logoId, url }) })
      .catch(() => cache.delete(logoId))
    return () => { cancelled = true }
  }, [logoId])
  return logoId && loaded?.id === logoId ? loaded.url : null
}
