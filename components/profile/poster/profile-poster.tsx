"use client"

import Link from "next/link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { EDITORIAL_BTN, SkeletonBlock } from "@/components/ui/editorial"
import { initials } from "@/lib/profile/poster-canvas"
import type { Poster, PosterArtist } from "@/lib/profile/poster"

/** Tamaño tipográfico de cada cabeza de cartel, de mayor a menor. */
const HEADLINER_SIZE = ["text-[2.6rem] sm:text-7xl", "text-4xl sm:text-6xl", "text-3xl sm:text-5xl"]

function Early() {
  return (
    <span className="ml-2 inline-block -rotate-3 bg-[#FF3B00] px-1.5 py-0.5 align-middle font-mono text-[9px] font-black uppercase tracking-widest text-black">
      Lo viste antes
    </span>
  )
}

function Mark({ artist }: { artist: PosterArtist }) {
  return (
    <>
      {artist.count > 1 && (
        <sup className="ml-1 font-mono text-[0.32em] font-bold tracking-wider text-black/50">×{artist.count}</sup>
      )}
      {artist.early ? <Early /> : artist.discovered ? <span className="ml-1 text-[#FF3B00]">✱</span> : null}
    </>
  )
}

function Stat({ value, label, href }: { value: string; label: string; href?: string }) {
  const cls = "flex w-full flex-col items-center bg-white px-1 py-3 text-center"
  const body = (
    <>
      <span className="font-mono text-xl font-black text-black">{value}</span>
      <span className="mt-1 font-mono text-[9px] font-bold uppercase tracking-widest text-black/50">
        {label}
        {href ? " ->" : ""}
      </span>
    </>
  )
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:bg-[#FF3B00]`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}

/** Hueco "en blanco" para cuando todavía no hay historial. */
function Blank({ className }: { className: string }) {
  return <p className={`border-2 border-dashed border-black/25 px-2 py-1 font-black uppercase leading-none text-black/20 ${className}`}>Tu cabeza de cartel</p>
}

/**
 * "Tu Cartel": tu historial como cartel de festival. Cabezas de cartel grandes, segunda línea
 * en medio, letra pequeña abajo. Con poco historial se muestra "en blanco" con huecos y un CTA.
 */
export function ProfilePoster({
  poster,
  loading,
  name,
  avatarUrl,
  tier,
  year,
  eventsCount,
  avgRating,
  points,
  nextTierPoints,
  pendingCount,
  followers,
  following,
  onOpenSettings,
  onFlip,
}: {
  poster: Poster
  loading: boolean
  name: string
  avatarUrl?: string | null
  tier: string
  year: number
  eventsCount: number
  avgRating: number
  points: number
  nextTierPoints: number
  pendingCount: number
  followers?: number
  following?: number
  onOpenSettings: () => void
  onFlip: () => void
}) {
  if (loading) return <SkeletonBlock className="h-96" />

  const { headliners, support, small, genres, totals, empty } = poster
  const pct = nextTierPoints > 0 ? Math.min((points / nextTierPoints) * 100, 100) : 0
  const remaining = Math.max(nextTierPoints - points, 0)

  return (
    <article className="relative border-2 border-black bg-white" aria-label="Tu cartel">
      {/* Cinta superior */}
      <div className="flex items-center justify-between border-b-2 border-black bg-black px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-white">
        <span>{"// Cartel · "}{year}</span>
        <button onClick={onOpenSettings} className="tracking-widest transition-colors hover:text-[#FF3B00]">
          [ Ajustes ]
        </button>
      </div>

      {/* Foto + nombre */}
      <div className="flex items-center gap-4 border-b-2 border-black px-4 py-5">
        <Avatar className="h-20 w-20 shrink-0 rounded-none border-2 border-black sm:h-24 sm:w-24">
          <AvatarImage src={avatarUrl ?? undefined} alt={name} className="rounded-none object-cover grayscale" />
          <AvatarFallback className="rounded-none bg-black font-sans text-2xl font-black text-white">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 break-words font-sans text-3xl font-black uppercase leading-[0.9] tracking-tighter text-black sm:text-5xl">
            {name}
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-block -rotate-3 border-2 border-[#FF3B00] px-1.5 py-0.5 font-mono text-[10px] font-black uppercase tracking-widest text-[#FF3B00]">
              {tier}
            </span>
            {followers != null && following != null && (
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/60">
                <Link href="/perfil/social?tab=followers" className="hover:text-[#FF3B00]">{followers} seguidores</Link>
                {" · "}
                <Link href="/perfil/social?tab=following" className="hover:text-[#FF3B00]">{following} siguiendo</Link>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Eventos / media / puntos */}
      <div className="grid grid-cols-3 gap-px border-b-2 border-black bg-black">
        <Stat value={String(eventsCount)} label="Eventos" />
        <Stat value={avgRating > 0 ? `${avgRating.toFixed(1)}★` : "—"} label="Media" />
        <Stat value={String(points)} label="Puntos" />
      </div>

      {/* Progreso de nivel */}
      <div className="space-y-2 border-b-2 border-dashed border-black px-4 py-3">
        <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-widest">
          <span className="text-black/50">Progreso</span>
          <span className="text-black">{points} / {nextTierPoints} pts</span>
        </div>
        <div className="h-3 w-full border border-black bg-white">
          <div className="h-full bg-[#FF3B00] transition-all duration-700 ease-out" style={{ width: `${pct}%` }} />
        </div>
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-black/50">
          {remaining > 0 ? `Te faltan ${remaining} pts para el siguiente nivel` : "Nivel máximo"}
        </p>
      </div>

      {/* Acceso al historial */}
      <Link
        href="/my-events"
        className="group flex items-center justify-between gap-3 border-b-2 border-black bg-black px-4 py-6 text-white transition-colors hover:bg-[#FF3B00] hover:text-black"
      >
        <div className="min-w-0">
          <p className="font-sans text-2xl font-black uppercase leading-none tracking-tight">
            [ Mis eventos · {eventsCount} ]
          </p>
          <p className="mt-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white/60 group-hover:text-black/70">
            Historial, reseñas y tu año en noches
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {pendingCount > 0 && (
            <span className="-rotate-3 bg-[#FF3B00] px-2 py-1 text-center font-mono text-[10px] font-black uppercase leading-tight tracking-widest text-black group-hover:bg-black group-hover:text-white">
              {pendingCount} por
              <br />
              valorar
            </span>
          )}
          <span className="font-mono text-lg font-black">-&gt;</span>
        </div>
      </Link>

      {/* Cabezas de cartel */}
      <div className="space-y-2 border-b-2 border-black px-4 py-5">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-[#FF3B00]">{"// Más vistos"}</p>
        {empty ? (
          <>
            <Blank className="text-[2.2rem] sm:text-6xl" />
            <Blank className="text-3xl sm:text-5xl" />
            <Blank className="text-2xl sm:text-4xl" />
          </>
        ) : (
          headliners.map((a, i) => (
            <p
              key={a.key}
              className={`break-words font-sans font-black uppercase leading-[0.9] tracking-tighter text-black ${HEADLINER_SIZE[i] ?? HEADLINER_SIZE[2]}`}
            >
              {a.name}
              <Mark artist={a} />
            </p>
          ))
        )}
      </div>

      {/* Segunda línea */}
      {support.length > 0 && (
        <p className="border-b-2 border-black px-4 py-4 font-sans text-lg font-black uppercase leading-snug tracking-tight text-black sm:text-2xl">
          {support.map((a, i) => (
            <span key={a.key}>
              {i > 0 && <span className="px-1.5 text-[#FF3B00]">·</span>}
              {a.name}
              <Mark artist={a} />
            </span>
          ))}
        </p>
      )}

      {/* Letra pequeña */}
      {small.length > 0 && (
        <p className="border-b-2 border-black px-4 py-3 font-mono text-[11px] font-bold uppercase leading-relaxed tracking-wider text-black/70">
          {small.map((a, i) => (
            <span key={a.key}>
              {i > 0 && " / "}
              {a.name}
              {a.early ? " ✱" : ""}
            </span>
          ))}
          {totals.artists > headliners.length + support.length + small.length && (
            <span className="text-black/40"> / +{totals.artists - headliners.length - support.length - small.length}</span>
          )}
        </p>
      )}

      {/* Géneros */}
      {genres.length > 0 && (
        <div className="flex flex-wrap gap-1 border-b-2 border-black bg-black py-3 pl-4 pr-14">
          {genres.map((g) => (
            <span key={g} className="font-mono text-[10px] font-bold uppercase tracking-widest text-white after:ml-1 after:text-[#FF3B00] after:content-['/'] last:after:content-['']">
              {g}
            </span>
          ))}
        </div>
      )}

      {/* En blanco: llamada a la acción */}
      {empty && (
        <div className="border-t-2 border-black bg-[#FF3B00] px-4 py-4">
          <p className="font-sans text-base font-black uppercase leading-tight text-black">
            Tu cartel se escribe yendo a conciertos.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/explora" className={EDITORIAL_BTN}>
              [ Descubrir artistas -&gt; ]
            </Link>
            <Link href="/my-tickets" className={EDITORIAL_BTN}>
              [ Mi noche ]
            </Link>
          </div>
        </div>
      )}

      {/* Esquina: dar la vuelta */}
      <button
        onClick={onFlip}
        aria-label="Dar la vuelta al cartel"
        className="absolute bottom-0 right-0 flex h-11 w-11 items-center justify-center border-l-2 border-t-2 border-black bg-white font-mono text-lg font-black text-black transition-colors hover:bg-black hover:text-white"
      >
        ↻
      </button>
    </article>
  )
}
