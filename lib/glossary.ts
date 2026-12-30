/**
 * Glosario del panel de promotora: cada término técnico del sector con una explicación de una frase y el
 * nombre en lenguaje llano. Lo consume `<HelpTip term="…" />`.
 */
export interface GlossaryEntry {
  /** Nombre que se muestra en el título del aviso. */
  label: string
  /** Una o dos frases, sin jerga. */
  text: string
}

export const GLOSSARY = {
  opcion: {
    label: "Opción",
    text: "Fecha reservada de palabra o por escrito mientras cierras los detalles. Caduca: si no la confirmas a tiempo, se libera.",
  },
  hold: {
    label: "Opción de fecha",
    text: "Reserva provisional de una fecha con un artista. La opción 1 tiene prioridad; la 2 espera por si la primera cae. En inglés, «hold».",
  },
  exclusividad: {
    label: "Exclusividad",
    text: "Cláusula que impide al artista tocar en una zona, y durante unos días antes y después, si firma contigo.",
  },
  contrato: {
    label: "Contrato",
    text: "Acuerdo por escrito con un artista, agencia o empresa: quién, cuándo, cuánto se paga y qué pasa si algo falla.",
  },
  tipocontrato: {
    label: "Tipo de contrato",
    text: "Actuación: un concierto concreto. Representación: llevar la carrera del artista. Venta de entradas: acuerdo con quien las vende. Festival privado: actuación en un evento cerrado.",
  },
  clausula: {
    label: "Cláusula",
    text: "Cada apartado numerado del contrato (pagos, cancelación…). Guarda las que repites para insertarlas sin reescribirlas.",
  },
  plantilla: {
    label: "Plantilla",
    text: "Punto de partida de un contrato: sus cláusulas en orden, el plan de pagos y el aspecto. Al usarla se copia; cambiarla no toca los contratos ya creados.",
  },
  rider: {
    label: "Rider",
    text: "Lo que el artista necesita en cada show: la parte técnica (sonido, luces, escenario) y la de hospitalidad.",
  },
  hospitalidad: {
    label: "Hospitalidad",
    text: "Lo que el artista necesita fuera del escenario: catering, camerino, dietas, alojamiento y transporte.",
  },
  publicar: {
    label: "Rider listo",
    text: "Marcado como definitivo. Solo un rider listo se puede vincular a un show.",
  },
  firma: {
    label: "Enviado y firmado",
    text: "Envíalo desde aquí con tu Gmail (o por tu cuenta), fírmalo fuera y sube el PDF firmado: queda como firmado.",
  },
  version: {
    label: "Versión",
    text: "Foto del contrato en un momento dado, para saber qué se cambió durante la negociación.",
  },
  enlacepublico: {
    label: "Enlace público",
    text: "Dirección que puede abrir cualquiera que la tenga, sin cuenta. Puedes ponerle caducidad, ver si se ha abierto y anularla.",
  },
  checklist: {
    label: "Checklist del rider",
    text: "Seguimiento de cada necesidad del rider para un show concreto: qué está confirmado y qué falta.",
  },
  liquidacion: {
    label: "Liquidación",
    text: "Cuentas finales de un show: lo que se vendió, lo que costó y lo que se paga o se cobra a cada parte.",
  },
  retencion: {
    label: "Retención (IRPF/IRNR)",
    text: "Parte del caché que se retiene y se ingresa a Hacienda al pagar a un artista, según su residencia fiscal.",
  },
  gantt: {
    label: "Calendario por recinto",
    text: "Calendario en barras: cada reserva es una barra de fecha a fecha, para ver solapes de un vistazo.",
  },
  bringthem: {
    label: "Bring Them",
    text: "Artistas que el público de tu ciudad pide que traigas. Cuantos más votos, más demanda.",
  },
  librodegira: {
    label: "Libro de gira",
    text: "Documento con lo que necesita saber quien viaja: horarios, trayectos, hotel y a quién llamar, concierto a concierto. En inglés, «tour book».",
  },
  cache: {
    label: "Caché",
    text: "Lo que cobra el artista por actuar.",
  },
  ficha: {
    label: "Ficha pública",
    text: "La página del show que ve el público: cartel, precio, sala y descripción. Hace falta antes de abrir la venta.",
  },
  sinasignar: {
    label: "Sin asignar",
    text: "Correos o contratos que todavía no sabes a qué producción pertenecen. Asígnalos o márcalos como generales.",
  },
} satisfies Record<string, GlossaryEntry>

export type GlossaryTerm = keyof typeof GLOSSARY
