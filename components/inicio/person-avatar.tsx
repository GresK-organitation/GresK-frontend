"use client"

import { useState } from "react"
import { photoUrl } from "@/lib/utils/image"

/** Foto de la persona en grises; sin foto (o si falla), sus iniciales. */
export function PersonAvatar({ name, url, className = "h-14 w-14 text-sm" }: {
  name: string
  url: string | null
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  // Sin foto propia el backend manda una de muestra (la misma cara para todos): mejor las iniciales.
  const src = url?.includes("main-sample") ? null : photoUrl(url, { w: 160, ar: "1:1" })
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()

  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full! bg-white font-sans font-black text-black ${className}`}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" onError={() => setFailed(true)} className="h-full w-full object-cover grayscale" />
      ) : (
        <span aria-hidden>{initials}</span>
      )}
    </span>
  )
}
