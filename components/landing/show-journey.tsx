"use client"

import Image from "next/image"
import { Journey, type JourneyScreen, type JourneyStep } from "./journey"

// Recorrido de un show por el panel, con una captura cada vez (public/landing/).

type Screen = JourneyScreen & { src: string; alt: string }

const STEPS: JourneyStep<Screen>[] = [
  {
    name: "Contrato",
    kicker: "Fase 1 · Contrato",
    title: "Del borrador a la firma, sin Word.",
    screens: [
      {
        label: "Tus contratos",
        caption: "Todos tus contratos y lo que necesita tu atención: pagos vencidos o shows sin firmar.",
        path: "gresk.app/promoter/contracts",
        src: "/landing/contratos.webp",
        alt: "Listado de contratos con avisos de pagos vencidos y contratos sin firmar",
      },
      {
        label: "Crear",
        caption: "Elige el tipo y la plantilla, vincúlalo al show y al artista, y revisa el documento antes de enviarlo.",
        path: "gresk.app/promoter/contracts/new",
        src: "/landing/contrato-nuevo.webp",
        alt: "Creación de contrato en tres pasos: tipo, plantilla y partes",
      },
      {
        label: "Firma y pagos",
        caption: "Contrato firmado con su calendario de pagos al artista.",
        path: "gresk.app/promoter/contracts/…",
        src: "/landing/contrato-pagos.webp",
        alt: "Contrato firmado con su calendario de pagos",
      },
    ],
  },
  {
    name: "Rider",
    kicker: "Fase 2 · Rider",
    title: "Técnico y hospitalidad, punto por punto.",
    screens: [
      {
        label: "Tus riders",
        caption: "Los riders de tus artistas y los shows que aún tienen necesidades sin confirmar.",
        path: "gresk.app/promoter/riders",
        src: "/landing/riders.webp",
        alt: "Listado de riders con avisos de necesidades sin confirmar",
      },
      {
        label: "Crear",
        caption: "Empieza desde una plantilla (banda, DJ, dúo acústico) o copia un rider anterior del artista.",
        path: "gresk.app/promoter/riders/new",
        src: "/landing/rider-nuevo.webp",
        alt: "Creación de rider: artista, nombre y plantilla de partida",
      },
      {
        label: "Editar",
        caption: "Cada necesidad con su cantidad y quién la pone: la sala, alquiler externo o el artista.",
        path: "gresk.app/promoter/riders/…/edit",
        src: "/landing/rider.webp",
        alt: "Editor de rider técnico con quién pone cada elemento",
      },
    ],
  },
  {
    name: "Producción",
    kicker: "Fase 3 · Producción",
    title: "Todo lo que necesita el show, enlazado.",
    screens: [
      {
        label: "Ficha del show",
        caption: "Sala, artista, contrato, rider, proveedores y presupuesto. Ves de un vistazo qué falta.",
        path: "gresk.app/promoter/shows/…",
        src: "/landing/produccion.webp",
        alt: "Ficha de producción con sus fases, contratos, rider, pagos y emails",
      },
    ],
  },
  {
    name: "Liquidación",
    kicker: "Fase 4 · Liquidación",
    title: "Cuentas cerradas la misma noche.",
    screens: [
      {
        label: "Liquidación",
        caption: "Ingresos, costes, facturas de proveedores y reparto con el artista en una sola hoja.",
        path: "gresk.app/promoter/finance/settlements/…",
        src: "/landing/liquidacion.webp",
        alt: "Liquidación con taquilla, comisiones y pago al artista",
      },
    ],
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

export function ShowJourney() {
  return (
    <Journey
      id="show"
      label="Fases de un show"
      steps={STEPS}
      browser
      more={{
        title: "Y mucho más.",
        body: "Todo lo que rodea a un show, en el mismo panel.",
        path: "gresk.app/promoter",
        items: MORE,
        note: "opciones de fecha con aviso antes de que caduquen y modo evento para escanear entradas la noche del show.",
      }}
      renderScreen={(screen) => (
        <div className="relative aspect-[16/10]">
          <Image src={screen.src} alt={screen.alt} fill sizes="(max-width: 1200px) 100vw, 1152px" className="object-cover object-top" />
        </div>
      )}
    />
  )
}
