import type { Metadata } from "next"
import Image from "next/image"
import { Analytics } from "@/components/landing/analytics"
import { FanJourney } from "@/components/landing/fan-journey"
import { LandingFooter } from "@/components/landing/landing-footer"
import { LandingSession } from "@/components/landing/landing-session"
import { LandingSurveys } from "@/components/landing/landing-surveys"
import { BTN_PRIMARY, BTN_SECONDARY, Eyebrow, FactGrid, H2, Phone, WRAP } from "@/components/landing/pieces"
import { ShowJourney } from "@/components/landing/show-journey"
import { LANDING_ONLY } from "@/lib/site"

// ── Configuración ────────────────────────────────────────────────────────────
// Con `videoSrc` o `callUrl` a null, su bloque o enlace no se pinta.

const LANDING_CONFIG = {
  /** Vídeo de demo en MP4: súbelo a public/landing/ y pon "/landing/demo.mp4", o una dirección https. */
  videoSrc: null as string | null,
  /** Imagen fija del vídeo antes de darle a reproducir. */
  videoPoster: "/landing/producciones-1080.webp",
  /** Enlace de reserva (Cal.com, Calendly…): sale en la encuesta y al enviarla. */
  callUrl: null as string | null,
}

const TITLE = "GresK · La música en directo, por sus dos lados"
const DESCRIPTION =
  "Una app para descubrir, vivir y recordar conciertos, y un panel para las promotoras que los hacen posibles. Cultura de salas, desde Barcelona."

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { siteName: "GresK", locale: "es_ES", type: "website", url: "/", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
}

// ── Contenido ────────────────────────────────────────────────────────────────

const CULTURE = [
  { tag: "Descubrir", body: "Quien empieza sale al lado de quien llena. Aquí la fama no ordena la lista." },
  { tag: "Salas", body: "Las salas tienen nombre, historia y público propio. No son una línea en la entrada." },
  { tag: "Criterio", body: "La opinión que cuenta es la de quien estuvo allí, no la de quien pasaba por internet." },
  { tag: "Memoria", body: "Lo que se vive en un concierto se guarda: la foto, la reseña y el sello de la sala." },
]

/** Lo que hace el público en la app y lo que recibe la promotora en el panel. */
const EXCHANGE = [
  {
    fan: "Pide que un artista toque en su ciudad.",
    promoter: "Bring Them",
    body: "Descubre qué artistas pide tu público en tu ciudad antes de programarlos.",
  },
  { fan: "Va a conciertos y descubre artistas.", promoter: "ADN musical", body: "Qué escucha la gente que compra entradas para tus shows." },
  { fan: "Valora la noche después de vivirla.", promoter: "Reseñas", body: "Valoraciones reales después de cada concierto." },
  {
    fan: "Encuentra plan para esta misma noche.",
    promoter: "Última hora",
    body: "Llena las últimas entradas con ofertas que lanzas desde el panel en dos clics.",
  },
]

const PAINS = [
  { tag: "Fechas", body: "Las opciones de sala en un Excel que solo entiende una persona." },
  { tag: "Papeleo", body: "Contratos en Word y riders en PDF perdidos entre correos." },
  { tag: "Correo", body: "Lo urgente de la sala enterrado bajo cien newsletters." },
  { tag: "Dinero", body: "La liquidación, a mano y a las tres de la mañana." },
]

const AUTOMATIONS = [
  {
    tag: "Urgente",
    tagClass: "self-start bg-[#FF3B00] px-1.5 py-0.5 text-black",
    title: "Tu correo, ordenado",
    body: "Conecta Gmail: lo urgente sube arriba, cada correo se asocia a su show y la IA te deja un borrador de respuesta.",
  },
  {
    tag: "[ ! ] 12 días",
    tagClass: "text-[#c42e00]",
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

// ── Página ───────────────────────────────────────────────────────────────────

export default function LandingPage() {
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
            <a href="#app" className="hidden hover:text-[#c42e00] sm:inline">La app</a>
            <a href="#promotoras" className="hidden hover:text-[#c42e00] sm:inline">Para promotoras</a>
            <a href="#estado" className="hidden hover:text-[#c42e00] md:inline">En qué punto estamos</a>
            {!LANDING_ONLY && <LandingSession />}
            <a href="#opinion" className="bg-black px-4 py-3 font-bold text-white hover:bg-neutral-800">
              Dar mi opinión →
            </a>
          </nav>
        </div>
      </header>

      <main id="contenido">
        {/* ── Hero ───────────────────────────────────────────── */}
        <section id="top" className={`${WRAP} scroll-mt-20 pb-16 pt-16 md:pt-[72px]`}>
          <Eyebrow>{"// Cultura de salas · Barcelona"}</Eyebrow>
          <h1 className="mt-5 max-w-[1080px] text-[clamp(44px,7vw,96px)]! font-black! leading-[0.92]! tracking-[-0.045em]!">
            La música en directo se vive en las salas.
          </h1>
          <p className="mt-6 max-w-[720px] text-lg leading-[1.45] text-black/70 md:text-xl">
            GresK une los dos lados del escenario: una app para descubrir, vivir y recordar conciertos, y un panel para
            las promotoras que los hacen posibles.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#app" className={BTN_PRIMARY}>Conocer la app ↓</a>
            <a href="#promotoras" className={BTN_SECONDARY}>Soy promotora ↓</a>
            <a href="#opinion" className={BTN_SECONDARY}>Dar mi opinión ↓</a>
          </div>

          <div className="relative mt-14 md:pb-16 md:pr-24">
            <div className="border-2 border-black bg-white shadow-[8px_8px_0_#000] md:shadow-[12px_12px_0_#000]">
              <div className="flex items-center gap-2 border-b-2 border-black px-3.5 py-2.5" aria-hidden="true">
                <span className="size-2.5 rounded-full border-[1.5px] border-black" />
                <span className="size-2.5 rounded-full border-[1.5px] border-black" />
                <span className="size-2.5 rounded-full border-[1.5px] border-black" />
                <span className="ml-3 font-mono text-[11px] uppercase tracking-[0.12em] text-black/60">
                  gresk.app/promoter/productions
                </span>
              </div>
              <Image
                src="/landing/producciones.webp"
                alt="Panel de GresK: listado de producciones con entradas vendidas, recaudación y avisos"
                width={2880}
                height={1800}
                preload
                sizes="(max-width: 1200px) 100vw, 1152px"
                className="block h-auto w-full"
              />
            </div>
            <Phone
              src="/landing/app-explora.webp"
              alt="App de GresK: el artista del día en Explora"
              preload
              className="relative mx-auto -mt-10 w-[220px] md:absolute md:bottom-0 md:right-0 md:mt-0 md:w-[250px]"
            />
          </div>
        </section>

        {/* ── 01 Cultura ─────────────────────────────────────── */}
        <section id="cultura" className="scroll-mt-20 bg-black py-[88px] text-white">
          <div className={WRAP}>
            <Eyebrow onBlack>01 / Por qué GresK</Eyebrow>
            <h2 className={`${H2} max-w-[900px] text-white`}>Una ciudad suena a lo que pasa en sus salas.</h2>
            <p className="mt-[18px] max-w-[680px] text-lg leading-normal text-white/75">
              Ahí se estrenan los grupos, se cruzan las escenas y alguien ve por primera vez a su banda favorita. Esa cultura
              merece algo más que un buscador de entradas: un sitio donde descubrirla, contarla y sostenerla.
            </p>
            <FactGrid items={CULTURE} className="mt-12" />
          </div>
        </section>

        {/* ── 02 La app ──────────────────────────────────────── */}
        <section id="app" className={`${WRAP} scroll-mt-20 py-24`}>
          <Eyebrow>02 / La app</Eyebrow>
          <h2 className={`${H2} max-w-[900px]`}>Un concierto empieza antes de la primera canción y no acaba con la última.</h2>
          <p className="mt-[18px] max-w-[640px] text-lg leading-normal text-black/70">
            Pasa por cada momento de un concierto, una pantalla cada vez. Son capturas de la app real; los artistas y las personas
            que salen, inventados.
          </p>

          <FanJourney />
        </section>

        {/* ── 03 Los dos lados ───────────────────────────────── */}
        <section id="publico" className="scroll-mt-20 bg-black py-24 text-white">
          <div className={WRAP}>
            <Eyebrow onBlack>03 / Los dos lados</Eyebrow>
            <h2 className={`${H2} max-w-[900px] text-white`}>Lo que vive el público ayuda a decidir qué se programa.</h2>
            <p className="mt-[18px] max-w-[680px] text-lg leading-normal text-white/75">
              Lo que las promotoras producen en el panel aparece en la app. Y lo que hace el público vuelve a ellas en forma de datos.
            </p>
            <ul className="mt-12 border-b border-white/35">
              {EXCHANGE.map((e) => (
                <li key={e.promoter} className="grid gap-4 border-t border-white/35 py-7 md:grid-cols-2 md:gap-12">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.12em] text-white/65">{"// El público"}</p>
                    <p className="mt-2.5 text-[22px] font-black leading-[1.2]">{e.fan}</p>
                  </div>
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#FF3B00]">→ {e.promoter}</p>
                    <p className="mt-2.5 text-[17px] leading-[1.45] text-white/85">{e.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── 04 Para promotoras ─────────────────────────────── */}
        <section id="promotoras" className={`${WRAP} scroll-mt-20 py-24`}>
          <Eyebrow>04 / Para promotoras</Eyebrow>
          <h2 className={`${H2} max-w-[900px]`}>Toda tu promotora en un panel.</h2>
          <p className="mt-[18px] max-w-[680px] text-lg leading-normal text-black/70">
            Del contrato a la liquidación: shows, contratos, riders, correo y dinero en un mismo sitio,
            conectados con un público que ya está buscando a qué concierto ir.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#opinion-promotora" className={BTN_PRIMARY}>Dar mi opinión (5 min) →</a>
            <a href="#recorrido" className={BTN_SECONDARY}>Ver cómo funciona ↓</a>
          </div>
        </section>

        {/* ── 05 ¿Te suena? ─────────────────────────────────── */}
        <section className="bg-black py-[88px] text-white">
          <div className={WRAP}>
            <Eyebrow onBlack>05 / ¿Te suena?</Eyebrow>
            <h2 className={`${H2} max-w-[820px] text-white`}>Cada show vive repartido en diez sitios distintos.</h2>
            <FactGrid items={PAINS} className="mt-12" />
          </div>
        </section>

        {/* ── 06 Recorrido ──────────────────────────────────── */}
        <section id="recorrido" className={`${WRAP} scroll-mt-20 pb-10 pt-24`}>
          <Eyebrow>06 / El recorrido de un show</Eyebrow>
          <h2 className={`${H2} max-w-[860px]`}>Un show, de principio a fin, sin cambiar de herramienta.</h2>
          <p className="mt-[18px] max-w-[640px] text-lg leading-normal text-black/70">
            Pasa por cada fase de un concierto, una pantalla cada vez. Todas son capturas del panel real.
          </p>

          <ShowJourney />
        </section>

        {/* ── 07 Lo que hace solo ───────────────────────────── */}
        <section className={`${WRAP} py-24`}>
          <Eyebrow>07 / Lo que GresK hace solo</Eyebrow>
          <h2 className={`${H2} max-w-[820px]`}>Menos tareas repetidas. Más tiempo para el show.</h2>
          <div className="relative mt-12 aspect-[16/8] overflow-hidden border-2 border-black shadow-[8px_8px_0_#000]">
            <Image
              src="/landing/emails.webp"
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

        {/* ── 08 Vídeo (solo si hay vídeo) ──────────────────── */}
        {cfg.videoSrc && (
          <section className={`${WRAP} pt-24`}>
            <Eyebrow>08 / Míralo en 60 segundos</Eyebrow>
            <video
              src={cfg.videoSrc}
              poster={cfg.videoPoster}
              preload="none"
              controls
              playsInline
              className="mt-6 aspect-video w-full border-2 border-black bg-black"
            />
          </section>
        )}

        {/* ── 09 En qué punto estamos ───────────────────────── */}
        <section id="estado" className={`${WRAP} scroll-mt-20 py-24`}>
          <div className="flex flex-col gap-8 md:flex-row md:gap-12">
            <div className="min-w-0 md:flex-1">
              <Eyebrow>{cfg.videoSrc ? "09" : "08"} / En qué punto estamos</Eyebrow>
              <h2 className="mt-3.5 text-[clamp(30px,4vw,48px)]! font-black! leading-[1.02]! tracking-[-0.035em]!">
                Estamos validando GresK con promotoras como la tuya.
              </h2>
            </div>
            <div className="flex min-w-0 flex-col gap-4 text-[17px] leading-[1.55] text-black/75 md:flex-1">
              <p>
                La app y el panel ya funcionan. El panel lo estamos probando con datos reales: producciones, contratos,
                riders, correo y liquidaciones.
              </p>
              <p>
                Antes de lanzarlo queremos entender cómo trabajáis las promotoras: qué os sobra, qué os falta y qué
                pagaríais por resolver. Y si vas a conciertos, qué usarías de la app. Tus respuestas deciden qué construimos a continuación.
              </p>
            </div>
          </div>
        </section>

        {/* ── 10 Encuesta ───────────────────────────────────── */}
        <section id="opinion" className="scroll-mt-20 border-y-2 border-black bg-white py-24">
          <div className="mx-auto w-full max-w-[820px] px-6">
            <Eyebrow>{cfg.videoSrc ? "10" : "09"} / Tu opinión</Eyebrow>
            <h2 className={H2}>Cuéntanos qué te sirve y qué no.</h2>
            <LandingSurveys callUrl={cfg.callUrl} />
          </div>
        </section>
      </main>

      <LandingFooter />
      <Analytics />
    </div>
  )
}
