"use client"

import Image from "next/image"

interface EventCardProps {
  title: string
  date: string
  venue: string
  imageUrl: string
}

export function EventCard({ title, date, venue, imageUrl }: EventCardProps) {
  return (
    <article className="group cursor-pointer border border-black bg-white transition-colors hover:bg-[#F4F1EA]">
      <div className="relative aspect-[4/5] w-full overflow-hidden border-b border-black bg-black/5">
        <Image
          src={imageUrl}
          alt={title}
          fill
          className="object-cover grayscale transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute left-0 top-0 bg-[#FF3B00] px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-black">
          {date}
        </span>
      </div>
      <div className="p-4">
        <h3 className="line-clamp-2 font-sans text-lg font-black uppercase leading-tight tracking-tight text-black">
          {title}
        </h3>
        <p className="mt-2 truncate font-mono text-[11px] font-bold uppercase tracking-widest text-black/50">
          {"//"} {venue}
        </p>
      </div>
    </article>
  )
}
