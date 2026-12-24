"use client"

import Link from "next/link"

function Row({ href, label, hint }: { href: string; label: string; hint?: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between gap-3 border-b border-black px-5 py-4 transition-colors last:border-b-0 hover:bg-black"
    >
      <div className="min-w-0">
        <p className="font-sans text-base font-black uppercase leading-tight text-black group-hover:text-white">{label}</p>
        {hint && <p className="mt-0.5 font-mono text-xs text-black/60 group-hover:text-white/60">{hint}</p>}
      </div>
      <span className="shrink-0 font-mono text-sm font-bold text-black group-hover:text-[#c42e00]">-&gt;</span>
    </Link>
  )
}

/** Pestaña "Cuenta" del reverso del cartel: privacidad y accesos a lo social. */
export function ProfileAccountPanel({
  isPrivate,
  privacySaving,
  pendingRequests,
  followers,
  following,
  onTogglePrivacy,
}: {
  isPrivate: boolean
  privacySaving: boolean
  pendingRequests: number
  followers?: number
  following?: number
  onTogglePrivacy: (next: boolean) => void
}) {
  return (
    <div className="border border-black bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-black px-5 py-4">
        <div>
          <p className="font-sans text-base font-black uppercase leading-tight text-black">Cuenta privada</p>
          <p className="mt-0.5 font-mono text-xs text-black/60">
            Solo tus seguidores aceptados ven tus seguidores y seguidos.
          </p>
        </div>
        <button
          onClick={() => onTogglePrivacy(!isPrivate)}
          disabled={privacySaving}
          role="switch"
          aria-checked={isPrivate}
          aria-label="Cuenta privada"
          className={`relative h-6 w-11 shrink-0 border border-black transition-colors disabled:opacity-50 ${
            isPrivate ? "bg-[#FF3B00]" : "bg-white"
          }`}
        >
          <span
            className={`absolute top-0.5 h-4 w-4 bg-black transition-transform ${
              isPrivate ? "translate-x-[22px]" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>

      {isPrivate && pendingRequests > 0 && (
        <Row
          href="/perfil/social?tab=requests"
          label={`${pendingRequests} solicitud${pendingRequests === 1 ? "" : "es"} de seguimiento`}
          hint="Acepta o rechaza"
        />
      )}
      <Row href="/perfil/social?tab=followers" label="Seguidores" hint={followers != null ? `${followers}` : undefined} />
      <Row href="/perfil/social?tab=following" label="Siguiendo" hint={following != null ? `${following}` : undefined} />
    </div>
  )
}
