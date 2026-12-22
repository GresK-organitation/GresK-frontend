"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { AuthModal } from "@/components/auth/auth-modal"
import { LandingSurvey } from "@/components/landing/landing-survey"
import { ShowJourney } from "@/components/landing/show-journey"

// ── Configuración ────────────────────────────────────────────────────────────
// Con `videoSrc` o `callUrl` a null, su bloque o enlace no se pinta.

const LANDING_CONFIG = {
  videoSrc: null as string | null,
  callUrl: null as string | null,
}

// ── Contenido ────────────────────────────────────────────────────────────────

const PAINS = [
  { tag: "Fechas", body: "Las opciones de sala en un Excel que solo entiende una persona." },
  { tag: "Papeleo", body: "Contratos en Word y riders en PDF perdidos entre correos." },
  { tag: "Correo", body: "Lo urgente de la sala enterrado bajo cien newsletters." },
  { tag: "Dinero", body: "La liquidación, a mano y a las tres de la mañana." },
]

const AUTOMATIONS = [
  {
    tag: "Urgente",
    tagClass: "self-start bg-[#FF3B00] px-1.5 py-0.5 text-white",
    title: "Tu correo, ordenado",
    body: "Conecta Gmail: lo urgente sube arriba, cada correo se asocia a su show y la IA te deja un borrador de respuesta.",
  },
  {
    tag: "[ ! ] 12 días",
    tagClass: "text-[#FF3B00]",
    title: "Avisos a tiempo",
    body: "Documentos que caducan, firmas pendientes y pagos por vencer, antes de que sean un problema.",
  },
  {
    tag: "Google · Outlook",
    tagClass: "text-black/65",
    title: "Tu calendario, sincronizado",
    body: "Shows, citas y tareas en el calendario que ya usas.",
  },
  {
    tag: "⌘ K",
    tagClass: "self-start border border-black px-1.5 py-px",
    title: "Todo a un atajo",
    body: "Busca cualquier show, contrato o artista y crea lo que necesites sin salir de la pantalla.",
  },
]

const AUDIENCE_DATA = [
  { tag: "Bring Them", body: "Descubre qué artistas pide tu público en tu ciudad antes de programarlos." },
  { tag: "ADN musical", body: "Qué escucha la gente que compra entradas para tus shows." },
  { tag: "Reseñas", body: "Valoraciones reales después de cada concierto." },
]

// ── Piezas comunes ───────────────────────────────────────────────────────────

const WRAP = "mx-auto w-full max-w-[1200px] px-6"
const EYEBROW = "font-mono text-xs uppercase tracking-[0.12em] text-[#FF3B00]"
const H2 = "mt-3.5 text-[clamp(32px,4.5vw,56px)]! font-black! leading-none! tracking-[-0.035em]!"
const BTN_PRIMARY =
  "inline-flex min-h-11 items-center bg-black px-6 py-4 font-bold text-white transition-colors hover:bg-neutral-800"
const BTN_SECONDARY =
  "inline-flex min-h-11 items-center border border-black bg-white px-6 py-4 font-bold text-black transition-colors hover:bg-[#F4F1EA]"

function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`${EYEBROW} ${className}`}>{children}</p>
}

function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="aspect-[9/18] overflow-hidden rounded-[28px] border-2 border-white bg-[#F4F1EA] text-black">
      {children}
    </div>
  )
}

// ── Página ───────────────────────────────────────────────────────────────────

export default function LandingPage() {
  const { isReady, isLoggedIn, role, logout } = useAuth()
  const [authOpen, setAuthOpen] = useState(false)
  const cfg = LANDING_CONFIG

  return (
    <div className="min-h-screen bg-[#F4F1EA] font-sans text-black">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-black focus:px-4 focus:py-2 focus:text-white"
      >
        Saltar al contenido
      </a>

      {/* ── Cabecera ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b-2 border-black bg-[#F4F1EA]">
        <div className={`${WRAP} flex flex-wrap items-center justify-between gap-4 py-4`}>
          <a href="#top" className="text-2xl font-black tracking-[-0.04em] text-black no-underline">
            GresK
          </a>
          <nav aria-label="Secciones" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <a href="#recorrido" className="hidden hover:text-[#FF3B00] sm:inline">Cómo funciona</a>
            <a href="#publico" className="hidden hover:text-[#FF3B00] sm:inline">Tu público</a>
            <a href="#estado" className="hidden hover:text-[#FF3B00] md:inline">En qué punto estamos</a>
            {isLoggedIn ? (
              <>
                <Link
                  href={role === "promoter" ? "/promoter" : role === "admin" ? "/admin" : "/feed"}
                  className="underline underline-offset-4 hover:text-[#FF3B00]"
                >
                  {role === "promoter" ? "Ir al panel" : "Ir a la app"}
                </Link>
                <button type="button" onClick={logout} className="underline underline-offset-4 hover:text-[#FF3B00]">
                  Salir
                </button>
              </>
            ) : isReady && (
              <button type="button" onClick={() => setAuthOpen(true)} className="underline underline-offset-4 hover:text-[#FF3B00]">
                Entrar
              </button>
            )}
            <a href="#opinion" className="bg-black px-4 py-3 font-bold text-white hover:bg-neutral-800">
              Dar mi opinión →
            </a>
          </nav>
        </div>
      </header>

      <main id="contenido">
        {/* ── Hero ───────────────────────────────────────────── */}
        <section id="top" className={`${WRAP} scroll-mt-20 pb-16 pt-16 md:pt-[72px]`}>
          <Eyebrow>{"// Para promotoras · fase de validación"}</Eyebrow>
          <h1 className="mt-5 max-w-[1000px] text-[clamp(44px,7vw,96px)]! font-black! leading-[0.92]! tracking-[-0.045em]!">
            Toda tu promotora en un panel.
          </h1>
          <p className="mt-6 max-w-[680px] text-lg leading-[1.45] text-black/70 md:text-xl">
            Del contrato a la liquidación: shows, contratos, riders, correo y dinero en un mismo sitio,
            conectados con un público que ya está buscando a qué concierto ir.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#opinion" className={BTN_PRIMARY}>Dar mi opinión (5 min) →</a>
            <a href="#recorrido" className={BTN_SECONDARY}>Ver cómo funciona ↓</a>
          </div>

          <div className="mt-14 border-2 border-black bg-white shadow-[8px_8px_0_#000] md:shadow-[12px_12px_0_#000]">
            <div className="flex items-center gap-2 border-b-2 border-black px-3.5 py-2.5" aria-hidden="true">
              <span className="size-2.5 rounded-full border-[1.5px] border-black" />
              <span className="size-2.5 rounded-full border-[1.5px] border-black" />
              <span className="size-2.5 rounded-full border-[1.5px] border-black" />
              <span className="ml-3 font-mono text-[11px] uppercase tracking-[0.12em] text-black/60">
                gresk.app/promoter/productions
              </span>
            </div>
            <Image
              src="/landing/producciones.jpg"
              alt="Panel de GresK: listado de producciones con entradas vendidas, recaudación y avisos"
              width={2880}
              height={1800}
              priority
              sizes="(max-width: 1200px) 100vw, 1152px"
              className="block h-auto w-full"
            />
          </div>
        </section>

        {/* ── 01 ¿Te suena? ─────────────────────────────────── */}
        <section className="bg-black py-[88px] text-white">
          <div className={WRAP}>
            <Eyebrow>01 / ¿Te suena?</Eyebrow>
            <h2 className={`${H2} max-w-[820px] text-white`}>Cada show vive repartido en diez sitios distintos.</h2>
            <div className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-px border border-white/35 bg-white/35">
              {PAINS.map((p) => (
                <div key={p.tag} className="bg-black p-6">
                  <p className="font-mono text-xs uppercase tracking-[0.12em] text-white/65">{"// "}{p.tag}</p>
                  <p className="mt-3 text-[19px] font-bold leading-[1.3]">{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── 02 Recorrido ──────────────────────────────────── */}
        <section id="recorrido" className={`${WRAP} scroll-mt-20 pb-10 pt-24`}>
          <Eyebrow>02 / El recorrido de un show</Eyebrow>
          <h2 className={`${H2} max-w-[860px]`}>Un show, de principio a fin, sin cambiar de herramienta.</h2>
          <p className="mt-[18px] max-w-[640px] text-lg leading-normal text-black/70">
            Pasa por cada fase de un concierto, una pantalla cada vez. Todas son capturas del panel real.
          </p>

          <ShowJourney />
        </section>

        {/* ── 03 Lo que hace solo ───────────────────────────── */}
        <section className={`${WRAP} py-24`}>
          <Eyebrow>03 / Lo que GresK hace solo</Eyebrow>
          <h2 className={`${H2} max-w-[820px]`}>Menos tareas repetidas. Más tiempo para el show.</h2>
          <div className="relative mt-12 aspect-[16/8] overflow-hidden border-2 border-black shadow-[8px_8px_0_#000]">
            <Image
              src="/landing/emails.jpg"
              alt="Bandeja de entrada de GresK con cada correo clasificado y asociado a su show"
              fill
              sizes="(max-width: 1200px) 100vw, 1152px"
              className="object-cover object-right-top"
            />
          </div>
          <div className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5">
            {AUTOMATIONS.map((a) => (
              <div key={a.title} className="flex flex-col gap-3 border border-black bg-white p-6">
                <p className={`font-mono text-[11px] uppercase tracking-[0.12em] ${a.tagClass}`}>{a.tag}</p>
                <h3 className="text-xl! font-black!">{a.title}</h3>
                <p className="text-[15px] leading-normal text-black/70">{a.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── 04 Tu público ─────────────────────────────────── */}
        <section id="publico" className="scroll-mt-20 bg-black py-24 text-white">
          <div className={WRAP}>
            <Eyebrow>04 / El otro lado: tu público</Eyebrow>
            <h2 className={`${H2} max-w-[900px] text-white`}>
              GresK no es solo un CRM. También es la app donde la gente decide a qué concierto ir.
            </h2>
            <p className="mt-[18px] max-w-[680px] text-lg leading-normal text-white/75">
              Lo que produces en el panel aparece en la app de los fans. Y lo que hacen los fans vuelve a ti en forma de datos.
            </p>

            <div className="mt-14 flex flex-wrap justify-center gap-8">
              <figure className="flex w-[260px] max-w-full flex-col gap-4">
                <PhoneFrame>
                  <div className="relative h-full w-full">
                    <Image
                      src="/landing/explora.jpg"
                      alt="Explora en el móvil: artista del día"
                      fill
                      sizes="260px"
                      className="object-cover object-top"
                    />
                  </div>
                </PhoneFrame>
                <figcaption>
                  <p className="text-lg font-black">Explora</p>
                  <p className="mt-2 text-sm leading-[1.45] text-white/75">
                    Tus artistas aparecen a quien le encaja su estilo, con su próximo concierto al lado.
                  </p>
                </figcaption>
              </figure>

              <figure className="flex w-[260px] max-w-full flex-col gap-4">
                <PhoneFrame>
                  <div className="flex h-full flex-col gap-3 px-3.5 py-[18px]" aria-hidden="true">
                    <p className="text-lg font-black">Mi Noche</p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em]">{"// Hoy · sáb 19 dic"}</p>
                    {[
                      { dot: "bg-[#FF3B00]", tag: "Tu entrada", tagClass: "text-[#FF3B00]", name: "Mango Social Club · 22:00" },
                      { dot: "bg-black", tag: "Última hora · −45 %", tagClass: "", name: "KORA · 23:30" },
                      { dot: "border-[1.5px] border-black", tag: "Para ti · cerca", tagClass: "", name: "Nil Moret · 20:00" },
                    ].map((r) => (
                      <div key={r.name} className="flex items-start gap-2">
                        <span className={`mt-[3px] size-2.5 shrink-0 rounded-full ${r.dot}`} />
                        <div>
                          <p className={`font-mono text-[9px] uppercase tracking-[0.12em] ${r.tagClass}`}>{r.tag}</p>
                          <p className="text-xs font-bold">{r.name}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </PhoneFrame>
                <figcaption>
                  <p className="text-lg font-black">Mi Noche</p>
                  <p className="mt-2 text-sm leading-[1.45] text-white/75">
                    La semana de cada fan en una línea de tiempo, con sugerencias cerca de lo que ya tiene.
                  </p>
                </figcaption>
              </figure>

              <figure className="flex w-[260px] max-w-full flex-col gap-4">
                <PhoneFrame>
                  <div className="flex h-full flex-col gap-3 px-3.5 py-[18px]" aria-hidden="true">
                    <p className="text-lg font-black">Última hora</p>
                    <div className="border border-black bg-white p-2.5">
                      <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#FF3B00]">Empieza en 3 h · quedan 18</p>
                      <p className="mt-1.5 text-sm font-black">Hexa · Tour 2027</p>
                      <p className="text-[11px] text-black/65">Sala Cobalto</p>
                      <p className="mt-2 text-xl font-black">−45 %</p>
                      <span className="mt-2 block bg-black p-2 text-center text-[11px] text-white">Comprar →</span>
                    </div>
                  </div>
                </PhoneFrame>
                <figcaption>
                  <p className="text-lg font-black">Última hora</p>
                  <p className="mt-2 text-sm leading-[1.45] text-white/75">
                    Llena las últimas entradas con ofertas que lanzas desde el panel en dos clics.
                  </p>
                </figcaption>
              </figure>
            </div>

            <div className="mt-14 grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-px border border-white/35 bg-white/35">
              {AUDIENCE_DATA.map((d) => (
                <div key={d.tag} className="bg-black p-6">
                  <p className="font-mono text-xs uppercase tracking-[0.12em] text-white/65">{"// "}{d.tag}</p>
                  <p className="mt-2.5 text-[17px] leading-[1.45]">{d.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── 05 Vídeo (solo si hay vídeo) ──────────────────── */}
        {cfg.videoSrc && (
          <section className={`${WRAP} pt-24`}>
            <Eyebrow>05 / Míralo en 60 segundos</Eyebrow>
            <video
              src={cfg.videoSrc}
              controls
              playsInline
              muted
              className="mt-6 aspect-video w-full border-2 border-black bg-black"
            />
          </section>
        )}

        {/* ── 06 En qué punto estamos ───────────────────────── */}
        <section id="estado" className={`${WRAP} scroll-mt-20 py-24`}>
          <div className="flex flex-col gap-8 md:flex-row md:gap-12">
            <div className="min-w-0 md:flex-1">
              <Eyebrow>{cfg.videoSrc ? "06" : "05"} / En qué punto estamos</Eyebrow>
              <h2 className="mt-3.5 text-[clamp(30px,4vw,48px)]! font-black! leading-[1.02]! tracking-[-0.035em]!">
                Estamos validando GresK con promotoras como la tuya.
              </h2>
            </div>
            <div className="flex min-w-0 flex-col gap-4 text-[17px] leading-[1.55] text-black/75 md:flex-1">
              <p>
                El panel ya funciona y lo estamos probando con datos reales: producciones, contratos, riders, correo y
                liquidaciones.
              </p>
              <p>
                Antes de lanzarlo queremos entender cómo trabajáis las promotoras: qué os sobra, qué os falta y qué
                pagaríais por resolver. Tus respuestas deciden qué construimos a continuación.
              </p>
            </div>
          </div>
        </section>

        {/* ── 07 Encuesta ───────────────────────────────────── */}
        <section id="opinion" className="scroll-mt-20 border-y-2 border-black bg-white py-24">
          <div className="mx-auto w-full max-w-[820px] px-6">
            <Eyebrow>{cfg.videoSrc ? "07" : "06"} / Tu opinión</Eyebrow>
            <h2 className={H2}>Siete preguntas. Cinco minutos.</h2>
            <LandingSurvey callUrl={cfg.callUrl} />
          </div>
        </section>
      </main>

      <footer className="bg-black py-10 text-white">
        <div className={`${WRAP} flex flex-wrap items-center justify-between gap-4`}>
          <span className="text-2xl font-black tracking-[-0.04em]">GresK</span>
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/70">Hecho para promotoras · 2026</span>
        </div>
      </footer>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  )
}
