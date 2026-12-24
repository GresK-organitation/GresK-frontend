"use client"

import { useRef, useState } from "react"
import Image from "next/image"

// Recorrido de un show: una sola pantalla que la promotora va pasando,
// una captura real del panel cada vez (public/landing/). Cada fase puede tener
// varias pantallas (listado, crear, detalle); "Siguiente" las recorre todas.

type Screen = { label: string; caption: string; path: string; src: string; alt: string }
type Step = { name: string; title: string; body: string; screens: Screen[] }

const STEPS: Step[] = [
  {
    name: "Contrato",
    title: "Del borrador a la firma, sin Word.",
    body: "Plantillas de cláusulas, firma digital, plazos de pago y cálculo de retenciones.",
    screens: [
      {
        label: "Tus contratos",
        caption: "Todos tus contratos y lo que necesita tu atención: pagos vencidos o shows sin firmar.",
        path: "promoter/contracts",
        src: "/landing/contratos.webp",
        alt: "Listado de contratos con avisos de pagos vencidos y contratos sin firmar",
      },
      {
        label: "Crear",
        caption: "Elige el tipo y la plantilla, vincúlalo al show y al artista, y revisa el documento antes de enviarlo.",
        path: "promoter/contracts/new",
        src: "/landing/contrato-nuevo.webp",
        alt: "Creación de contrato en tres pasos: tipo, plantilla y partes",
      },
      {
        label: "Firma y pagos",
        caption: "Contrato firmado con su calendario de pagos al artista.",
        path: "promoter/contracts/…",
        src: "/landing/contrato-pagos.webp",
        alt: "Contrato firmado con su calendario de pagos",
      },
    ],
  },
  {
    name: "Rider",
    title: "Técnico y hospitalidad, punto por punto.",
    body: "Prepara el rider una vez y reutilízalo en cada show, con quién pone cada cosa.",
    screens: [
      {
        label: "Tus riders",
        caption: "Los riders de tus artistas y los shows que aún tienen necesidades sin confirmar.",
        path: "promoter/riders",
        src: "/landing/riders.webp",
        alt: "Listado de riders con avisos de necesidades sin confirmar",
      },
      {
        label: "Crear",
        caption: "Empieza desde una plantilla (banda, DJ, dúo acústico) o copia un rider anterior del artista.",
        path: "promoter/riders/new",
        src: "/landing/rider-nuevo.webp",
        alt: "Creación de rider: artista, nombre y plantilla de partida",
      },
      {
        label: "Editar",
        caption: "Cada necesidad con su cantidad y quién la pone: la sala, alquiler externo o el artista.",
        path: "promoter/riders/…/edit",
        src: "/landing/rider.webp",
        alt: "Editor de rider técnico con quién pone cada elemento",
      },
    ],
  },
  {
    name: "Producción",
    title: "Todo lo que necesita el show, enlazado.",
    body: "Sala, artista, contrato, rider, proveedores y presupuesto. Ves de un vistazo qué falta.",
    screens: [
      {
        label: "Ficha del show",
        caption: "Sala, artista, contrato, rider, proveedores y presupuesto. Ves de un vistazo qué falta.",
        path: "promoter/shows/…",
        src: "/landing/produccion.webp",
        alt: "Ficha de producción con sus fases, contratos, rider, pagos y emails",
      },
    ],
  },
  {
    name: "Liquidación",
    title: "Cuentas cerradas la misma noche.",
    body: "Ingresos, costes, facturas de proveedores y reparto con el artista en una sola hoja.",
    screens: [
      {
        label: "Liquidación",
        caption: "Ingresos, costes, facturas de proveedores y reparto con el artista en una sola hoja.",
        path: "promoter/finance/settlements/…",
        src: "/landing/liquidacion.webp",
        alt: "Liquidación con taquilla, comisiones y pago al artista",
      },
    ],
  },
  {
    name: "Y mucho más",
    title: "Y mucho más.",
    body: "Todo lo que rodea a un show, en el mismo panel.",
    screens: [],
  },
]

const MORE = [
  { tag: "Artistas", body: "Ficha de cada artista con su EPK, la banda, el historial de giras y su tirón en redes." },
  { tag: "Directorio", body: "Salas con su ficha técnica y proveedores con su catálogo de precios." },
  { tag: "Viabilidad", body: "Presupuesto y simulador de ingresos y costes antes de confirmar la fecha." },
  { tag: "Finanzas", body: "Facturas de proveedores, retenciones y el resultado de cada show." },
  { tag: "Plantillas", body: "Tu biblioteca de cláusulas y documentos para no empezar nunca de cero." },
  { tag: "Bring Them", body: "Qué artistas pide el público de tu ciudad antes de programarlos." },
]

// Cada pantalla del recorrido, en orden. "Y mucho más" ocupa una sin captura.
const FRAMES = STEPS.flatMap((s, step) =>
  s.screens.length ? s.screens.map((_, screen) => ({ step, screen })) : [{ step, screen: -1 }],
)
const FIRST_FRAME = STEPS.map((_, step) => FRAMES.findIndex((f) => f.step === step))
const ALL_SCREENS = STEPS.flatMap((s) => s.screens)

const NAV_BTN =
  "inline-flex min-h-11 items-center border border-black px-4 font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-35"

export function ShowJourney() {
  const [frame, setFrame] = useState(0)
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([])
  const { step: active, screen: screenIdx } = FRAMES[frame]
  const step = STEPS[active]
  const screen = screenIdx >= 0 ? step.screens[screenIdx] : null
  const lastFrame = FRAMES.length - 1
  const lastStep = STEPS.length - 1

  const goStep = (i: number, focus = false) => {
    const next = Math.max(0, Math.min(lastStep, i))
    setFrame(FIRST_FRAME[next])
    if (focus) tabsRef.current[next]?.focus()
  }

  const onTabKey = (e: React.KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: lastStep }
    if (e.key in keys) {
      e.preventDefault()
      goStep(keys[e.key], true)
    }
  }

  return (
    <div className="mt-12">
      {/* Pestañas: una fase del show cada una */}
      <div
        role="tablist"
        aria-label="Fases de un show"
        onKeyDown={onTabKey}
        className="grid grid-cols-2 gap-px border border-black bg-black sm:grid-cols-5"
      >
        {STEPS.map((s, i) => {
          const sel = i === active
          return (
            <button
              key={s.name}
              ref={(el) => { tabsRef.current[i] = el }}
              type="button"
              role="tab"
              id={`journey-tab-${i}`}
              aria-selected={sel}
              aria-controls="journey-panel"
              tabIndex={sel ? 0 : -1}
              onClick={() => goStep(i)}
              className={`flex min-h-14 flex-col items-start justify-center px-3 py-2 text-left transition-colors ${
                i === lastStep ? "col-span-2 sm:col-span-1" : ""
              } ${sel ? "bg-black text-white" : i < active ? "bg-[#F4F1EA] text-black hover:bg-white" : "bg-white text-black hover:bg-[#F4F1EA]"}`}
            >
              <span className={`font-mono text-[11px] tracking-[0.12em] ${sel ? "text-[#FF3B00]" : "text-black/65"}`}>
                {i === lastStep ? "+" : String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-sm font-bold md:text-base">{s.name}</span>
            </button>
          )
        })}
      </div>

      {/* Barra de progreso: avanza con cada pantalla */}
      <div className="mt-3 h-1.5 border border-black bg-white" aria-hidden="true">
        <div className="h-full bg-black transition-[width] duration-500 ease-out" style={{ width: `${((frame + 1) / FRAMES.length) * 100}%` }} />
      </div>

      <div id="journey-panel" role="tabpanel" aria-labelledby={`journey-tab-${active}`} className="mt-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-12">
          <div className="min-w-0 max-w-[640px]" aria-live="polite">
            <p className="font-mono text-xs uppercase tracking-[0.12em]">
              {active === lastStep ? "Y además" : `Fase ${active + 1} · ${step.name}`}
              {screen && step.screens.length > 1 && ` · ${screen.label} (${screenIdx + 1} de ${step.screens.length})`}
            </p>
            <h3 className="mt-2.5 text-[28px]! font-black! tracking-[-0.03em]! md:text-[32px]!">{step.title}</h3>
            <p className="mt-3 text-[17px] leading-normal text-black/70">{screen?.caption ?? step.body}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={() => setFrame(frame - 1)} disabled={frame === 0} className={`${NAV_BTN} bg-white text-black hover:bg-[#F4F1EA]`}>
              ← Anterior
            </button>
            <button
              type="button"
              onClick={() => setFrame(frame + 1)}
              disabled={frame === lastFrame}
              className={`${NAV_BTN} bg-black text-white hover:bg-neutral-800`}
            >
              Siguiente →
            </button>
          </div>
        </div>

        {/* Pantallas de la fase (listado, crear, detalle) */}
        {step.screens.length > 1 && (
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={`Pantallas de ${step.name}`}>
            {step.screens.map((s, i) => (
              <button
                key={s.src}
                type="button"
                aria-pressed={i === screenIdx}
                onClick={() => setFrame(FIRST_FRAME[active] + i)}
                className={`min-h-10 border border-black px-3 font-mono text-xs uppercase tracking-[0.12em] transition-colors ${
                  i === screenIdx ? "bg-black text-white" : "bg-white text-black hover:bg-[#F4F1EA]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        {/* La captura activa y, ya cargadas detrás, la anterior y la siguiente: así no parpadea al cambiar. */}
        <div className="mt-6 border-2 border-black bg-white shadow-[8px_8px_0_#000] md:shadow-[12px_12px_0_#000]">
          <div className="flex items-center gap-2 border-b-2 border-black px-3.5 py-2.5" aria-hidden="true">
            <span className="size-2.5 rounded-full border-[1.5px] border-black" />
            <span className="size-2.5 rounded-full border-[1.5px] border-black" />
            <span className="size-2.5 rounded-full border-[1.5px] border-black" />
            <span className="ml-3 truncate font-mono text-[11px] uppercase tracking-[0.12em] text-black/60">
              gresk.app/{screen?.path ?? "promoter"}
            </span>
          </div>
          <div className={`relative bg-[#F4F1EA] ${screen ? "aspect-[16/10]" : ""}`}>
            {ALL_SCREENS.map((s, i) => {
              const on = s === screen
              if (Math.abs(i - frame) > 1) return null
              return (
                <Image
                  key={s.src}
                  src={s.src}
                  alt={on ? s.alt : ""}
                  aria-hidden={!on}
                  fill
                  sizes="(max-width: 1200px) 100vw, 1152px"
                  className={`object-cover object-top transition-opacity duration-300 ${on ? "opacity-100" : "opacity-0"}`}
                />
              )
            })}
            {!screen && (
              <div className="relative flex h-full flex-col justify-center p-5 md:p-12">
                <ul className="grid gap-px border border-black bg-black sm:grid-cols-2 lg:grid-cols-3">
                  {MORE.map((m) => (
                    <li key={m.tag} className="bg-white p-5 md:p-6">
                      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#FF3B00]">{`// ${m.tag}`}</p>
                      <p className="mt-2.5 text-base leading-normal">{m.body}</p>
                    </li>
                  ))}
                </ul>
                <p className="mt-6 text-[15px] leading-normal text-black/70">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-black">En camino ·</span>{" "}
                  opciones de fecha con aviso antes de que caduquen y modo evento para escanear entradas la noche del show.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
