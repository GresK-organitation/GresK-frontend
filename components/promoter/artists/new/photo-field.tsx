"use client"

import Image from "next/image"
import { useRef, type ChangeEvent } from "react"
import { Camera, Upload, Trash2 } from "lucide-react"
import type { ArtistDraft, UpdateDraft } from "./draft"
import { Label } from "./section-card"

export function PhotoField({ draft, update }: { draft: ArtistDraft; update: UpdateDraft }) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isLinked = draft.spotifyArtistId !== ""

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (draft.imagePreview && draft.imageFile) URL.revokeObjectURL(draft.imagePreview)
    update("imageFile", file)
    update("imagePreview", URL.createObjectURL(file))
  }

  function clearImage() {
    if (draft.imageFile) URL.revokeObjectURL(draft.imagePreview ?? "")
    update("imageFile", null)
    // Vuelve a la guardada o a la de Spotify, si las hay
    update("imagePreview", draft.savedPhoto ?? (draft.spotifyImageUrl || null))
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  return (
    <div className="mt-8">
      <div className="mb-2 flex items-center justify-between">
        <Label>Foto del artista</Label>
        {isLinked && draft.spotifyImageUrl && !draft.imageFile && !draft.savedPhoto && (
          <span className="font-mono text-[11px] text-black/65">Desde Spotify</span>
        )}
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
      />
      {draft.imagePreview ? (
        <div className="mt-2 overflow-hidden border border-black bg-white">
          <div className="relative aspect-[4/5] w-full sm:aspect-video">
            <Image
              src={draft.imagePreview}
              alt="Foto artista"
              fill
              sizes="(max-width: 1152px) 100vw, 1152px"
              className="object-cover grayscale"
            />
          </div>
          <div className="flex items-center justify-between gap-2 p-4">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-black hover:text-white"
            >
              <Upload className="h-3 w-3" />
              {draft.imageFile ? "Reemplazar" : "Subir foto propia"}
            </button>
            {draft.imageFile && (
              <button
                onClick={clearImage}
                className="flex items-center gap-1.5 border border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-black/60 transition-colors hover:bg-black hover:text-white"
              >
                <Trash2 className="h-3 w-3" />
                {draft.savedPhoto ? "Dejar la que tenía" : "Eliminar"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <button
          onClick={() => fileInputRef.current?.click()}
          className="mt-2 flex w-full flex-col items-center justify-center gap-3 border-2 border-dashed border-black bg-white py-14 transition-colors hover:bg-[#F4F1EA]"
        >
          <div className="flex h-14 w-14 items-center justify-center border border-black bg-[#F4F1EA]">
            <Camera className="h-6 w-6 text-black" />
          </div>
          <p className="font-mono text-sm font-bold text-black">
            Haz click para subir la foto
          </p>
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
            JPG, PNG · Recomendado 800×800px
          </p>
        </button>
      )}
    </div>
  )
}
