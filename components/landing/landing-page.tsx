import type { Metadata } from "next"
import Image from "next/image"
import { Analytics } from "./analytics"
import { ca } from "./content/ca"
import { es, type LandingContent } from "./content/es"
import { FanJourney } from "./fan-journey"
import { LandingFooter } from "./landing-footer"
import { LandingSession } from "./landing-session"
import { LandingSurveys } from "./landing-surveys"
import { LanguageSwitch } from "./language-switch"
import { BTN_PRIMARY, BTN_SECONDARY, Eyebrow, FactGrid, H2, Phone, WRAP } from "./pieces"
import { ShowJourney } from "./show-journey"
import type { SurveyLang } from "@/lib/api/landing"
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

const CONTENT: Record<SurveyLang, LandingContent> = { es, ca }
const PATHS = { es: "/", ca: "/ca" }

export function landingMetadata(lang: SurveyLang): Metadata {
  const { title, description } = CONTENT[lang].meta
  const url = PATHS[lang]
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url, languages: { ...PATHS, "x-default": PATHS.es } },
    openGraph: { siteName: "GresK", locale: lang === "ca" ? "ca_ES" : "es_ES", type: "website", url, title, description },
    twitter: { card: "summary_large_image", title, description },
  }
}

/** Aspecto de la etiqueta de cada `automations.items`. */
const AUTOMATION_TAGS = [
  "self-start bg-[#FF3B00] px-1.5 py-0.5 text-black",
  "text-[#c42e00]",
  "text-black/65",
  "self-start border border-black px-1.5 py-px",
]

// ── Página ───────────────────────────────────────────────────────────────────

/** La landing entera, en el idioma que le pasen: castellano en `/` y catalán en `/ca`. */
export function LandingPage({ lang }: { lang: SurveyLang }) {
  const cfg = LANDING_CONFIG
  const t = CONTENT[lang]

  return (
    <div lang={lang} className="min-h-screen bg-[#F4F1EA] font-sans text-black">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-black focus:px-4 focus:py-2 focus:text-white"
      >
        {t.skip}
      </a>

      {/* ── Cabecera ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b-2 border-black bg-[#F4F1EA]">
        <div className={`${WRAP} flex flex-wrap items-center justify-between gap-x-3 gap-y-4 py-4`}>
          <a href="#top" className="text-2xl font-black tracking-[-0.04em] text-black no-underline">
            GresK
          </a>
          <nav aria-label={t.nav.label} className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm sm:gap-x-6">
            <a href="#app" className="hidden hover:text-[#c42e00] sm:inline">{t.nav.app}</a>
            <a href="#promotoras" className="hidden hover:text-[#c42e00] sm:inline">{t.nav.promoters}</a>
            <a href="#estado" className="hidden hover:text-[#c42e00] md:inline">{t.nav.status}</a>
            {!LANDING_ONLY && <LandingSession t={t.session} />}
            <LanguageSwitch lang={lang} />
            <a href="#opinion" className="bg-black px-3 py-3 sm:px-4 font-bold text-white hover:bg-neutral-800">
              <span className="sm:hidden">{t.nav.opinionShort}</span>
              <span className="hidden sm:inline">{t.nav.opinion}</span> →
            </a>
          </nav>
        </div>
      </header>

      <main id="contenido">
        {/* ── Hero ───────────────────────────────────────────── */}
        <section id="top" className={`${WRAP} scroll-mt-20 pb-16 pt-16 md:pt-[72px]`}>
          <Eyebrow>{`// ${t.hero.eyebrow}`}</Eyebrow>
          <h1 className="mt-5 max-w-[1080px] text-[clamp(44px,7vw,96px)]! font-black! leading-[0.92]! tracking-[-0.045em]!">
            {t.hero.title}
          </h1>
          <p className="mt-6 max-w-[720px] text-lg leading-[1.45] text-black/70 md:text-xl">{t.hero.body}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#app" className={BTN_PRIMARY}>{t.hero.app} ↓</a>
            <a href="#promotoras" className={BTN_SECONDARY}>{t.hero.promoter} ↓</a>
            <a href="#opinion" className={BTN_SECONDARY}>{t.nav.opinion} ↓</a>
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
                alt={t.hero.panelAlt}
                width={2880}
                height={1800}
                preload
                sizes="(max-width: 1200px) 100vw, 1152px"
                className="block h-auto w-full"
              />
            </div>
            <Phone
              src="/landing/app-explora.webp"
              alt={t.hero.phoneAlt}
              preload
              className="relative mx-auto -mt-10 w-[220px] md:absolute md:bottom-0 md:right-0 md:mt-0 md:w-[250px]"
            />
          </div>
        </section>

        {/* ── 01 Cultura ─────────────────────────────────────── */}
        <section id="cultura" className="scroll-mt-20 bg-black py-[88px] text-white">
          <div className={WRAP}>
            <Eyebrow onBlack>01 / {t.culture.eyebrow}</Eyebrow>
            <h2 className={`${H2} max-w-[900px] text-white`}>{t.culture.title}</h2>
            <p className="mt-[18px] max-w-[680px] text-lg leading-normal text-white/75">{t.culture.body}</p>
            <FactGrid items={t.culture.items} className="mt-12" />
          </div>
        </section>

        {/* ── 02 La app ──────────────────────────────────────── */}
        <section id="app" className={`${WRAP} scroll-mt-20 py-24`}>
          <Eyebrow>02 / {t.app.eyebrow}</Eyebrow>
          <h2 className={`${H2} max-w-[900px]`}>{t.app.title}</h2>
          <p className="mt-[18px] max-w-[640px] text-lg leading-normal text-black/70">{t.app.body}</p>

          <FanJourney t={t.app} nav={t.journey} />
        </section>

        {/* ── 03 Los dos lados ───────────────────────────────── */}
        <section id="publico" className="scroll-mt-20 bg-black py-24 text-white">
          <div className={WRAP}>
            <Eyebrow onBlack>03 / {t.exchange.eyebrow}</Eyebrow>
            <h2 className={`${H2} max-w-[900px] text-white`}>{t.exchange.title}</h2>
            <p className="mt-[18px] max-w-[680px] text-lg leading-normal text-white/75">{t.exchange.body}</p>
            <ul className="mt-12 border-b border-white/35">
              {t.exchange.items.map((e) => (
                <li key={e.promoter} className="grid gap-4 border-t border-white/35 py-7 md:grid-cols-2 md:gap-12">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.12em] text-white/65">{`// ${t.exchange.audience}`}</p>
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
          <Eyebrow>04 / {t.promoters.eyebrow}</Eyebrow>
          <h2 className={`${H2} max-w-[900px]`}>{t.promoters.title}</h2>
          <p className="mt-[18px] max-w-[680px] text-lg leading-normal text-black/70">{t.promoters.body}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#opinion-promotora" className={BTN_PRIMARY}>{t.promoters.opinion} →</a>
            <a href="#recorrido" className={BTN_SECONDARY}>{t.promoters.how} ↓</a>
          </div>
        </section>

        {/* ── 05 ¿Te suena? ─────────────────────────────────── */}
        <section className="bg-black py-[88px] text-white">
          <div className={WRAP}>
            <Eyebrow onBlack>05 / {t.pains.eyebrow}</Eyebrow>
            <h2 className={`${H2} max-w-[820px] text-white`}>{t.pains.title}</h2>
            <FactGrid items={t.pains.items} className="mt-12" />
          </div>
        </section>

        {/* ── 06 Recorrido ──────────────────────────────────── */}
        <section id="recorrido" className={`${WRAP} scroll-mt-20 pb-10 pt-24`}>
          <Eyebrow>06 / {t.show.eyebrow}</Eyebrow>
          <h2 className={`${H2} max-w-[860px]`}>{t.show.title}</h2>
          <p className="mt-[18px] max-w-[640px] text-lg leading-normal text-black/70">{t.show.body}</p>

          <ShowJourney t={t.show} nav={t.journey} />
        </section>

        {/* ── 07 Lo que hace solo ───────────────────────────── */}
        <section className={`${WRAP} py-24`}>
          <Eyebrow>07 / {t.automations.eyebrow}</Eyebrow>
          <h2 className={`${H2} max-w-[820px]`}>{t.automations.title}</h2>
          <div className="relative mt-12 aspect-[16/8] overflow-hidden border-2 border-black shadow-[8px_8px_0_#000]">
            <Image
              src="/landing/emails.webp"
              alt={t.automations.imageAlt}
              fill
              sizes="(max-width: 1200px) 100vw, 1152px"
              className="object-cover object-right-top"
            />
          </div>
          <div className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5">
            {t.automations.items.map((a, i) => (
              <div key={a.title} className="flex flex-col gap-3 border border-black bg-white p-6">
                <p className={`font-mono text-[11px] uppercase tracking-[0.12em] ${AUTOMATION_TAGS[i]}`}>{a.tag}</p>
                <h3 className="text-xl! font-black!">{a.title}</h3>
                <p className="text-[15px] leading-normal text-black/70">{a.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── 08 Vídeo (solo si hay vídeo) ──────────────────── */}
        {cfg.videoSrc && (
          <section className={`${WRAP} pt-24`}>
            <Eyebrow>08 / {t.video.eyebrow}</Eyebrow>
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
              <Eyebrow>{cfg.videoSrc ? "09" : "08"} / {t.status.eyebrow}</Eyebrow>
              <h2 className="mt-3.5 text-[clamp(30px,4vw,48px)]! font-black! leading-[1.02]! tracking-[-0.035em]!">
                {t.status.title}
              </h2>
            </div>
            <div className="flex min-w-0 flex-col gap-4 text-[17px] leading-[1.55] text-black/75 md:flex-1">
              {t.status.body.map((text) => <p key={text}>{text}</p>)}
            </div>
          </div>
        </section>

        {/* ── 10 Encuesta ───────────────────────────────────── */}
        <section id="opinion" className="scroll-mt-20 border-y-2 border-black bg-white py-24">
          <div className="mx-auto w-full max-w-[820px] px-6">
            <Eyebrow>{cfg.videoSrc ? "10" : "09"} / {t.opinion.eyebrow}</Eyebrow>
            <h2 className={H2}>{t.opinion.title}</h2>
            <LandingSurveys t={t.survey} lang={lang} callUrl={cfg.callUrl} />
          </div>
        </section>
      </main>

      <LandingFooter t={t.footer} />
      <Analytics />
    </div>
  )
}
