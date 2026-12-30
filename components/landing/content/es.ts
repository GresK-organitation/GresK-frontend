// Textos de la landing en castellano. Los de catalán, en ca.ts, tienen la misma forma.

export const es = {
  meta: {
    title: "GresK · La música en directo, por sus dos lados",
    description:
      "Una app para descubrir, vivir y recordar conciertos, y un panel para las promotoras que los hacen posibles. Cultura de salas, desde Barcelona.",
  },
  skip: "Saltar al contenido",
  nav: { label: "Secciones", app: "La app", promoters: "Para promotoras", status: "En qué punto estamos", opinion: "Dar mi opinión", opinionShort: "Opina" },
  session: { login: "Entrar", toPanel: "Ir al panel", toApp: "Ir a la app", logout: "Salir" },
  hero: {
    eyebrow: "Cultura de salas · Barcelona",
    title: "La música en directo se vive en las salas.",
    body: "GresK une los dos lados del escenario: una app para descubrir, vivir y recordar conciertos, y un panel para las promotoras que los hacen posibles.",
    app: "Conocer la app",
    promoter: "Soy promotora",
    panelAlt: "Panel de GresK: listado de producciones con entradas vendidas, recaudación y avisos",
    phoneAlt: "App de GresK: el artista del día en Explora",
  },
  culture: {
    eyebrow: "Por qué GresK",
    title: "Una ciudad suena a lo que pasa en sus salas.",
    body: "Ahí se estrenan los grupos, se cruzan las escenas y alguien ve por primera vez a su banda favorita. Esa cultura merece algo más que un buscador de entradas: un sitio donde descubrirla, contarla y sostenerla.",
    items: [
      { tag: "Descubrir", body: "Quien empieza sale al lado de quien llena. Aquí la fama no ordena la lista." },
      { tag: "Salas", body: "Las salas tienen nombre, historia y público propio. No son una línea en la entrada." },
      { tag: "Criterio", body: "La opinión que cuenta es la de quien estuvo allí, no la de quien pasaba por internet." },
      { tag: "Memoria", body: "Lo que se vive en un concierto se guarda: la foto, la reseña y el sello de la sala." },
    ],
  },
  journey: { previous: "Anterior", next: "Siguiente", more: "Y mucho más", also: "Y además", of: "de", screensOf: "Pantallas de", coming: "En camino" },
  app: {
    eyebrow: "La app",
    title: "Un concierto empieza antes de la primera canción y no acaba con la última.",
    body: "Pasa por cada momento de un concierto, una pantalla cada vez. Son capturas de la app real; los artistas y las personas que salen, inventados.",
    tabs: "Pantallas de la app",
    steps: [
      {
        name: "Explora",
        kicker: "Antes · Explora",
        title: "Descubre a quien aún no conoces.",
        screens: [
          {
            label: "Explora",
            caption: "Un recorrido que cambia cada día por los artistas que están tocando. No hace falta cuenta ni saber qué buscas.",
            points: [
              "No ordena por fama: primero quien tiene concierto y quien acaba de llegar.",
              "Cada tarjeta dice por qué está ahí: tu género, a quién suena, cuándo toca.",
              "Escúchalo y guárdalo sin salir de la pantalla.",
            ],
            alts: [
              "Explora: el artista del día, con el aviso de que toca esta semana",
              "Explora: los conciertos de esta semana y un artista sugerido por su género",
            ],
          },
        ],
      },
      {
        name: "Inicio",
        kicker: "Antes · Inicio",
        title: "Lo que se cuenta en las salas.",
        screens: [
          {
            label: "Inicio",
            caption: "Tu gente y sus conciertos: quién fue, qué le pareció y qué te recomienda. El boca a boca de siempre, en un solo sitio.",
            points: [
              "Historias con las fotos y reseñas de quien sigues.",
              "Reseñas agrupadas por concierto, no por orden de llegada.",
              "Creadores que conocen la escena y explican por qué ir.",
            ],
            alts: [
              "Inicio: historias de la gente que sigues y el concierto del que más se habla",
              "Inicio: un periodista recomienda un concierto y explica por qué",
            ],
          },
        ],
      },
      {
        name: "Mi Noche",
        kicker: "La noche · Mi Noche",
        title: "Tu semana de conciertos, noche a noche.",
        screens: [
          {
            label: "Mi Noche",
            caption: "Tus entradas, lo que encaja contigo y las ofertas de última hora, en una sola línea de tiempo.",
            points: [
              "El QR sale solo el día del concierto.",
              "Busca como hablas: «techno este finde».",
              "Te propone planes por tus géneros o cerca del concierto que ya tienes.",
            ],
            alts: [
              "Mi Noche: resumen de la semana con una entrada para hoy y una oferta",
              "Mi Noche: línea de tiempo con los conciertos de cada noche",
            ],
          },
        ],
      },
      {
        name: "Entradas",
        kicker: "La noche · Conciertos y entradas",
        title: "De la ficha a la puerta.",
        screens: [
          {
            label: "Entradas",
            caption: "Quién toca, cómo suena en directo, cuánto cuesta y cómo llegar. Compras y la entrada queda en tu móvil.",
            points: [
              "Precio y entradas que quedan, a la vista.",
              "Pide una canción antes del concierto y vota las de los demás.",
              "Venta anticipada para quien más vive las salas.",
            ],
            alts: [
              "Ficha de un concierto con su fecha, su sala, el precio y las entradas que quedan",
              "Entrada con su código QR para enseñar en la puerta",
            ],
          },
        ],
      },
      {
        name: "Reseñas",
        kicker: "Después · Reseñas",
        title: "Opina quien estuvo allí.",
        screens: [
          {
            label: "Reseñas",
            caption: "Solo se puede valorar un concierto con la entrada escaneada en la puerta. Así la nota la ponen quienes lo vivieron.",
            points: [
              "Artista, sonido, ambiente, sala y repertorio, por separado.",
              "Tu nota, comparada con la del resto del público.",
              "Primero lees a la gente que sigues.",
            ],
            alts: [
              "Ficha de un concierto pasado con su nota media y el reparto de las valoraciones",
              "Reseñas del público, con la asistencia verificada",
            ],
          },
        ],
      },
      {
        name: "Perfil",
        kicker: "Después · Perfil",
        title: "Tu historia en directo.",
        screens: [
          {
            label: "Perfil",
            caption: "Un cartel con los artistas que más has visto, un pasaporte con el sello de cada sala y tu ADN musical.",
            points: [
              "Cada concierto suma puntos y sube tu nivel.",
              "Tu ADN musical se dibuja con los conciertos que vives y valoras.",
              "Comparte tu cartel como imagen.",
            ],
            alts: [
              "Perfil: cartel con el nivel, los conciertos vividos y los artistas más vistos",
              "Pasaporte musical: nivel Oro y el sello de cada concierto",
            ],
          },
        ],
      },
    ],
    more: {
      title: "Y para quien vive en las salas.",
      body: "Lo que hay más allá de las pantallas principales.",
      items: [
        { tag: "Diario", body: "Apunta también los conciertos de antes de GresK, con fotos y notas." },
        { tag: "Listas", body: "Colecciones de conciertos para guardar, compartir y seguir." },
        { tag: "Creadores", body: "Periodistas y gente de la escena que recomiendan con nombre y apellidos." },
        { tag: "Tendencias", body: "Los artistas, las salas y los géneros de los que más se habla." },
        { tag: "Última hora", body: "Entradas con descuento para las noches más próximas." },
        { tag: "Quiero verlo", body: "Pide que un artista toque en tu ciudad. Las promotoras ven cuánta gente lo pide." },
      ],
    },
  },
  exchange: {
    eyebrow: "Los dos lados",
    title: "Lo que vive el público ayuda a decidir qué se programa.",
    body: "Lo que las promotoras producen en el panel aparece en la app. Y lo que hace el público vuelve a ellas en forma de datos.",
    audience: "El público",
    /** Lo que hace el público en la app y lo que recibe la promotora en el panel. */
    items: [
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
    ],
  },
  promoters: {
    eyebrow: "Para promotoras",
    title: "Toda tu promotora en un panel.",
    body: "Del contrato a la liquidación: shows, contratos, riders, correo y dinero en un mismo sitio, conectados con un público que ya está buscando a qué concierto ir.",
    opinion: "Dar mi opinión (5 min)",
    how: "Ver cómo funciona",
  },
  pains: {
    eyebrow: "¿Te suena?",
    title: "Cada show vive repartido en diez sitios distintos.",
    items: [
      { tag: "Fechas", body: "Las opciones de sala en un Excel que solo entiende una persona." },
      { tag: "Papeleo", body: "Contratos en Word y riders en PDF perdidos entre correos." },
      { tag: "Correo", body: "Lo urgente de la sala enterrado bajo cien newsletters." },
      { tag: "Dinero", body: "La liquidación, a mano y a las tres de la mañana." },
    ],
  },
  show: {
    eyebrow: "El recorrido de un show",
    title: "Un show, de principio a fin, sin cambiar de herramienta.",
    body: "Pasa por cada fase de un concierto, una pantalla cada vez. Todas son capturas del panel real.",
    tabs: "Fases de un show",
    steps: [
      {
        name: "Contrato",
        kicker: "Fase 1 · Contrato",
        title: "Del borrador a la firma, sin Word.",
        screens: [
          {
            label: "Tus contratos",
            caption: "Todos tus contratos y lo que necesita tu atención: pagos vencidos o shows sin firmar.",
            alt: "Listado de contratos con avisos de pagos vencidos y contratos sin firmar",
          },
          {
            label: "Crear",
            caption: "Elige el tipo y la plantilla, vincúlalo al show y al artista, y revisa el documento antes de enviarlo.",
            alt: "Creación de contrato en tres pasos: tipo, plantilla y partes",
          },
          {
            label: "Firma y pagos",
            caption: "Contrato firmado con su calendario de pagos al artista.",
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
            alt: "Listado de riders con avisos de necesidades sin confirmar",
          },
          {
            label: "Crear",
            caption: "Empieza desde una plantilla (banda, DJ, dúo acústico) o copia un rider anterior del artista.",
            alt: "Creación de rider: artista, nombre y plantilla de partida",
          },
          {
            label: "Editar",
            caption: "Cada necesidad con su cantidad y quién la pone: la sala, alquiler externo o el artista.",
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
            alt: "Liquidación con taquilla, comisiones y pago al artista",
          },
        ],
      },
    ],
    more: {
      title: "Y mucho más.",
      body: "Todo lo que rodea a un show, en el mismo panel.",
      items: [
        { tag: "Artistas", body: "Ficha de cada artista con su EPK, la banda, el historial de giras y su tirón en redes." },
        { tag: "Directorio", body: "Salas con su ficha técnica y proveedores con su catálogo de precios." },
        { tag: "Viabilidad", body: "Presupuesto y simulador de ingresos y costes antes de confirmar la fecha." },
        { tag: "Finanzas", body: "Facturas de proveedores, retenciones y el resultado de cada show." },
        { tag: "Plantillas", body: "Tu biblioteca de cláusulas y documentos para no empezar nunca de cero." },
        { tag: "Bring Them", body: "Qué artistas pide el público de tu ciudad antes de programarlos." },
      ],
      note: "opciones de fecha con aviso antes de que caduquen y modo evento para escanear entradas la noche del show.",
    },
  },
  automations: {
    eyebrow: "Lo que GresK hace solo",
    title: "Menos tareas repetidas. Más tiempo para el show.",
    imageAlt: "Bandeja de entrada de GresK con cada correo clasificado y asociado a su show",
    items: [
      {
        tag: "Urgente",
        title: "Tu correo, ordenado",
        body: "Conecta Gmail: lo urgente sube arriba, cada correo se asocia a su show y la IA te deja un borrador de respuesta.",
      },
      {
        tag: "[ ! ] 12 días",
        title: "Avisos a tiempo",
        body: "Documentos que caducan, firmas pendientes y pagos por vencer, antes de que sean un problema.",
      },
      {
        tag: "Google · Outlook",
        title: "Tu calendario, sincronizado",
        body: "Shows, citas y tareas en el calendario que ya usas.",
      },
      {
        tag: "⌘ K",
        title: "Todo a un atajo",
        body: "Busca cualquier show, contrato o artista y crea lo que necesites sin salir de la pantalla.",
      },
    ],
  },
  video: { eyebrow: "Míralo en 60 segundos" },
  status: {
    eyebrow: "En qué punto estamos",
    title: "Estamos validando GresK con promotoras como la tuya.",
    body: [
      "La app y el panel ya funcionan. El panel lo estamos probando con datos reales: producciones, contratos, riders, correo y liquidaciones.",
      "Antes de lanzarlo queremos entender cómo trabajáis las promotoras: qué os sobra, qué os falta y qué pagaríais por resolver. Y si vas a conciertos, qué usarías de la app. Tus respuestas deciden qué construimos a continuación.",
    ],
  },
  opinion: { eyebrow: "Tu opinión", title: "Cuéntanos qué te sirve y qué no." },
  survey: {
    choose: "Elige tu encuesta",
    fanTab: { name: "Voy a conciertos", detail: "6 preguntas · 2 min" },
    promoterTab: { name: "Soy promotora", detail: "7 preguntas · 5 min" },
    /** Cómo se lee cada opción. Lo que se guarda es siempre el castellano, para que la hoja sume juntos los dos idiomas. */
    options: {} as Record<string, string>,
    several: "(varias)",
    picked: "Elegidas:",
    ownWords: "Cuéntanoslo con tus palabras",
    email: "Tu correo",
    optional: "(opcional)",
    privacyBefore: "He leído y acepto la",
    privacyLink: "política de privacidad",
    privacyHint: "Hace falta solo si dejas tu correo: lo usaremos para contestarte sobre GresK.",
    send: "Enviar respuestas",
    sending: "Enviando…",
    received: "Recibido",
    call: "Reservar una llamada de 20 min",
    orCall: "o reserva una llamada de 20 min",
    errors: {
      offline: "No hay conexión. Inténtalo otra vez en un momento.",
      invalid: "Revisa las respuestas. Para dejarnos tu correo tienes que aceptar la política de privacidad.",
      tooMany: "Has enviado varias respuestas seguidas. Espera unos minutos.",
      closed: "Ahora mismo no podemos recoger respuestas. Inténtalo más tarde.",
      failed: "No se pudo enviar. Inténtalo otra vez en un momento.",
    },
    fan: {
      concerts: "1. ¿A cuántos conciertos vas al año?",
      discovery: "2. ¿Cómo te enteras de los conciertos?",
      features: "3. Elige las 3 funciones que más usarías",
      unused: "4. ¿Y cuáles no usarías?",
      wouldUse: "5. ¿Usarías GresK para tu próximo concierto?",
      missing: "6. ¿Qué te haría ir a más conciertos?",
      emailPlaceholder: "tu@correo.com",
      thanks: "Gracias. Tus respuestas nos ayudan a decidir qué mejorar.",
    },
    promoter: {
      shows: "1. ¿Cuántos shows producís al año?",
      tools: "2. ¿Con qué os organizáis hoy?",
      pain: "3. ¿Qué es lo que más tiempo os quita?",
      features: "4. Elige las 3 funciones que más te interesan",
      price: "5. ¿Cuánto pagaríais al mes por GresK?",
      priceHint: "(orientativo)",
      wish: "6. ¿Te gustaría que creáramos alguna funcionalidad nueva para ti?",
      wishDetail: "¿Cuál? Cuéntanos qué necesitas",
      wishPlaceholder: "Por ejemplo: venta de merchandising, gestión de viajes de la banda…",
      pilot: "7. ¿Te interesaría probarlo como promotora piloto?",
      emailPlaceholder: "tu@promotora.com",
      thanks: "Gracias. Te escribimos esta semana.",
    },
  },
  footer: { label: "Información legal", legal: "Aviso legal", privacy: "Privacidad", cookies: "Cookies", tagline: "Cultura de salas · Barcelona · 2026" },
}

export type LandingContent = typeof es
