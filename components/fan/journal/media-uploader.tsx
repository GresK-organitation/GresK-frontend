"use client"

import Image from "next/image"
import { useRef, useState } from "react"
import { Camera, Film, Trash2 } from "lucide-react"
import type { MediaType } from "@/lib/api/types/journal"

export interface PendingMedia {
  id: string
  file: File
  mediaType: MediaType
  preview: string
  durationSeconds?: number
}

interface Props {
  items: PendingMedia[]
  onChange: (items: PendingMedia[]) => void
  maxPhotos?: number
  maxVideos?: number
}

export function MediaUploader({ items, onChange, maxPhotos = 10, maxVideos = 5 }: Props) {
  const photoInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const [videoError, setVideoError] = useState<string | null>(null)

  const photoCount = items.filter((i) => i.mediaType === "PHOTO").length
  const videoCount = items.filter((i) => i.mediaType === "VIDEO").length

  function handlePhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    const remaining = maxPhotos - photoCount
    const toAdd: PendingMedia[] = files.slice(0, remaining).map((file) => ({
      id: crypto.randomUUID(),
      file,
      mediaType: "PHOTO",
      preview: URL.createObjectURL(file),
    }))
    onChange([...items, ...toAdd])
    if (photoInputRef.current) photoInputRef.current.value = ""
  }

  function handleVideo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setVideoError(null)
    if (videoCount >= maxVideos) {
      setVideoError(`Máximo ${maxVideos} vídeos por entrada`)
      return
    }
    // Validación de duración solo en cliente: el backend no puede inspeccionar
    // el fichero server-side (ver limitación documentada en el plan de implementación).
    const video = document.createElement("video")
    video.preload = "metadata"
    video.onloadedmetadata = () => {
      const duration = video.duration
      URL.revokeObjectURL(video.src)
      if (duration > 15) {
        setVideoError("El vídeo debe durar 15 segundos o menos")
        return
      }
      onChange([
        ...items,
        {
          id: crypto.randomUUID(),
          file,
          mediaType: "VIDEO",
          preview: URL.createObjectURL(file),
          durationSeconds: Math.round(duration),
        },
      ])
    }
    video.src = URL.createObjectURL(file)
    if (videoInputRef.current) videoInputRef.current.value = ""
  }

  function remove(id: string) {
    const item = items.find((i) => i.id === id)
    if (item) URL.revokeObjectURL(item.preview)
    onChange(items.filter((i) => i.id !== id))
  }

  return (
    <div>
      <input ref={photoInputRef} type="file" accept="image/*" multiple onChange={handlePhotos} className="hidden" />
      <input ref={videoInputRef} type="file" accept="video/*" onChange={handleVideo} className="hidden" />

      {items.length > 0 && (
        <div className="mb-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {items.map((item) => (
            <div key={item.id} className="group relative aspect-square overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
              {item.mediaType === "PHOTO" ? (
                <Image src={item.preview} alt="" fill className="object-cover grayscale" />
              ) : (
                <video src={item.preview} className="h-full w-full object-cover grayscale" muted />
              )}
              <button
                aria-label="Quitar archivo"
                type="button"
                onClick={() => remove(item.id)}
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white opacity-0 transition-opacity group-hover:opacity-100"
              >
                <Trash2 className="h-3 w-3" />
              </button>
              {item.mediaType === "VIDEO" && (
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/70 px-1.5 py-0.5 text-[9px] font-bold text-white">
                  {item.durationSeconds}s
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => photoInputRef.current?.click()}
          disabled={photoCount >= maxPhotos}
          className="flex flex-1 items-center justify-center gap-2 rounded-full border border-gray-300 bg-white py-3 text-xs font-bold uppercase tracking-widest text-black transition-all hover:border-black disabled:opacity-40"
        >
          <Camera className="h-3.5 w-3.5" /> Fotos ({photoCount}/{maxPhotos})
        </button>
        <button
          type="button"
          onClick={() => videoInputRef.current?.click()}
          disabled={videoCount >= maxVideos}
          className="flex flex-1 items-center justify-center gap-2 rounded-full border border-gray-300 bg-white py-3 text-xs font-bold uppercase tracking-widest text-black transition-all hover:border-black disabled:opacity-40"
        >
          <Film className="h-3.5 w-3.5" /> Vídeo ({videoCount}/{maxVideos})
        </button>
      </div>
      {videoError && <p className="mt-2 text-xs font-semibold text-red-600">{videoError}</p>}
      <p className="mt-2 text-[10px] font-semibold text-gray-500">Los vídeos no pueden superar los 15 segundos.</p>
    </div>
  )
}
