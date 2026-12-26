"use client"

import { Journey, type JourneyScreen, type JourneyStep } from "./journey"
import { Phone, type Shot } from "./pieces"

// Recorrido por la app de fans: antes, durante y después del concierto. Las capturas son de la demo, a 390 × 780 (public/landing/).

type Screen = JourneyScreen & { points: string[]; shots: [Shot, Shot] }

const STEPS: JourneyStep<Screen>[] = [
  {
    name: "Explora",
    kicker: "Antes · Explora",
    title: "Descubre a quien aún no conoces.",
    screens: [
      {
        label: "Explora",
        caption: "Un recorrido que cambia cada día por los artistas que están tocando. No hace falta cuenta ni saber qué buscas.",
        path: "App · Explora",
        points: [
          "No ordena por fama: primero quien tiene concierto y quien acaba de llegar.",
          "Cada tarjeta dice por qué está ahí: tu género, a quién suena, cuándo toca.",
          "Escúchalo y guárdalo sin salir de la pantalla.",
        ],
        shots: [
          { src: "/landing/app-explora.webp", alt: "Explora: el artista del día, con el aviso de que toca esta semana" },
          { src: "/landing/app-explora-semana.webp", alt: "Explora: los conciertos de esta semana y un artista sugerido por su género" },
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
        path: "App · Inicio",
        points: [
          "Historias con las fotos y reseñas de quien sigues.",
          "Reseñas agrupadas por concierto, no por orden de llegada.",
          "Creadores que conocen la escena y explican por qué ir.",
        ],
        shots: [
          { src: "/landing/app-inicio.webp", alt: "Inicio: historias de la gente que sigues y el concierto del que más se habla" },
          { src: "/landing/app-inicio-creador.webp", alt: "Inicio: un periodista recomienda un concierto y explica por qué" },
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
        path: "App · Mi Noche",
        points: [
          "El QR sale solo el día del concierto.",
          "Busca como hablas: «techno este finde».",
          "Te propone planes por tus géneros o cerca del concierto que ya tienes.",
        ],
        shots: [
          { src: "/landing/app-noche.webp", alt: "Mi Noche: resumen de la semana con una entrada para hoy y una oferta" },
          { src: "/landing/app-noche-linea.webp", alt: "Mi Noche: línea de tiempo con los conciertos de cada noche" },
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
        path: "App · Conciertos y entradas",
        points: [
          "Precio y entradas que quedan, a la vista.",
          "Pide una canción antes del concierto y vota las de los demás.",
          "Venta anticipada para quien más vive las salas.",
        ],
        shots: [
          { src: "/landing/app-concierto.webp", alt: "Ficha de un concierto con su fecha, su sala, el precio y las entradas que quedan" },
          { src: "/landing/app-entrada.webp", alt: "Entrada con su código QR para enseñar en la puerta" },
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
        path: "App · Reseñas",
        points: [
          "Artista, sonido, ambiente, sala y repertorio, por separado.",
          "Tu nota, comparada con la del resto del público.",
          "Primero lees a la gente que sigues.",
        ],
        shots: [
          { src: "/landing/app-resenas.webp", alt: "Ficha de un concierto pasado con su nota media y el reparto de las valoraciones" },
          { src: "/landing/app-resenas-gente.webp", alt: "Reseñas del público, con la asistencia verificada" },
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
        path: "App · Perfil",
        points: [
          "Cada concierto suma puntos y sube tu nivel.",
          "Tu ADN musical se dibuja con los conciertos que vives y valoras.",
          "Comparte tu cartel como imagen.",
        ],
        shots: [
          { src: "/landing/app-perfil.webp", alt: "Perfil: cartel con el nivel, los conciertos vividos y los artistas más vistos" },
          { src: "/landing/app-pasaporte.webp", alt: "Pasaporte musical: nivel Oro y el sello de cada concierto" },
        ],
      },
    ],
  },
]

const MORE = [
  { tag: "Diario", body: "Apunta también los conciertos de antes de GresK, con fotos y notas." },
  { tag: "Listas", body: "Colecciones de conciertos para guardar, compartir y seguir." },
  { tag: "Creadores", body: "Periodistas y gente de la escena que recomiendan con nombre y apellidos." },
  { tag: "Tendencias", body: "Los artistas, las salas y los géneros de los que más se habla." },
  { tag: "Última hora", body: "Entradas con descuento para las noches más próximas." },
  { tag: "Quiero verlo", body: "Pide que un artista toque en tu ciudad. Las promotoras ven cuánta gente lo pide." },
]

export function FanJourney() {
  return (
    <Journey
      id="app"
      label="Pantallas de la app"
      steps={STEPS}
      more={{ title: "Y para quien vive en las salas.", body: "Lo que hay más allá de las pantallas principales.", path: "App", items: MORE }}
      renderScreen={(screen) => (
        <div className="grid items-center gap-8 p-5 md:grid-cols-[1fr_auto] md:gap-12 md:p-12">
          <ul className="order-2 border-b border-black/25 md:order-1">
            {screen.points.map((point) => (
              <li key={point} className="border-t border-black/25 py-4 text-base leading-normal lg:text-lg">{point}</li>
            ))}
          </ul>
          <div className="order-1 mx-auto grid w-full max-w-[540px] grid-cols-2 gap-3 sm:gap-6 md:order-2 md:w-[400px] lg:w-[540px]">
            {screen.shots.map((shot) => <Phone key={shot.src} {...shot} />)}
          </div>
        </div>
      )}
    />
  )
}
