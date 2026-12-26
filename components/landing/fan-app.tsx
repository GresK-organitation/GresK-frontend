import Image from "next/image"
import { Eyebrow, H2, WRAP } from "./pieces"

// La app de fans, pantalla a pantalla. Las capturas son de la demo, a 390 × 780 (public/landing/).

type Shot = { src: string; alt: string }
type Feature = { moment: string; name: string; title: string; body: string; points: string[]; shots: [Shot, Shot] }

const FEATURES: Feature[] = [
  {
    moment: "Antes",
    name: "Explora",
    title: "Descubre a quien aún no conoces.",
    body: "Un recorrido que cambia cada día por los artistas que están tocando. No hace falta cuenta ni saber qué buscas.",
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
  {
    moment: "Antes",
    name: "Inicio",
    title: "Lo que se cuenta en las salas.",
    body: "Tu gente y sus conciertos: quién fue, qué le pareció y qué te recomienda. El boca a boca de siempre, en un solo sitio.",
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
  {
    moment: "La noche",
    name: "Mi Noche",
    title: "Tu semana de conciertos, noche a noche.",
    body: "Tus entradas, lo que encaja contigo y las ofertas de última hora, en una sola línea de tiempo.",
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
  {
    moment: "La noche",
    name: "Conciertos y entradas",
    title: "De la ficha a la puerta.",
    body: "Quién toca, cómo suena en directo, cuánto cuesta y cómo llegar. Compras y la entrada queda en tu móvil.",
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
  {
    moment: "Después",
    name: "Reseñas",
    title: "Opina quien estuvo allí.",
    body: "Solo se puede valorar un concierto con la entrada escaneada en la puerta. Así la nota la ponen quienes lo vivieron.",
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
  {
    moment: "Después",
    name: "Perfil",
    title: "Tu historia en directo.",
    body: "Un cartel con los artistas que más has visto, un pasaporte con el sello de cada sala y tu ADN musical.",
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
]

const MORE = [
  { tag: "Diario", body: "Apunta también los conciertos de antes de GresK, con fotos y notas." },
  { tag: "Listas", body: "Colecciones de conciertos para guardar, compartir y seguir." },
  { tag: "Creadores", body: "Periodistas y gente de la escena que recomiendan con nombre y apellidos." },
  { tag: "Tendencias", body: "Los artistas, las salas y los géneros de los que más se habla." },
  { tag: "Última hora", body: "Entradas con descuento para las noches más próximas." },
  { tag: "Quiero verlo", body: "Pide que un artista toque en tu ciudad. Las promotoras ven cuánta gente lo pide." },
]

export function Phone({ src, alt, className = "", preload = false }: Shot & { className?: string; preload?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-[28px] border-[6px] border-black bg-[#F4F1EA] ${className}`}>
      <Image
        src={src}
        alt={alt}
        width={780}
        height={1560}
        preload={preload}
        sizes="(max-width: 640px) 45vw, 270px"
        className="block h-auto w-full"
      />
    </div>
  )
}

export function FanApp({ index }: { index: string }) {
  return (
    <section id="app" className={`${WRAP} scroll-mt-20 py-24`}>
      <Eyebrow>{index} / La app</Eyebrow>
      <h2 className={`${H2} max-w-[900px]`}>Un concierto empieza antes de la primera canción y no acaba con la última.</h2>
      <p className="mt-[18px] max-w-[640px] text-lg leading-normal text-black/70">
        GresK te acompaña antes, durante y después. Las pantallas son de la app real; los artistas y las personas que salen, inventados.
      </p>

      <ol className="mt-14">
        {FEATURES.map((f, i) => (
          <li key={f.name} className="grid items-center gap-10 border-t-2 border-black py-14 md:grid-cols-2 md:gap-16">
            <div className={i % 2 ? "md:order-2" : ""}>
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-black/65">
                <span className="mr-3 bg-black px-2 py-1 text-white">{f.moment}</span>
                {f.name}
              </p>
              <h3 className="mt-5 text-[clamp(28px,3.4vw,42px)]! font-black! leading-[1.02]! tracking-[-0.03em]!">{f.title}</h3>
              <p className="mt-4 text-lg leading-normal text-black/70">{f.body}</p>
              <ul className="mt-6 border-b border-black/25">
                {f.points.map((point) => (
                  <li key={point} className="border-t border-black/25 py-3 text-[15px] leading-normal">{point}</li>
                ))}
              </ul>
            </div>
            <div className="mx-auto grid w-full max-w-[540px] grid-cols-2 items-start gap-4 sm:gap-6">
              <Phone {...f.shots[0]} />
              <Phone {...f.shots[1]} className="mt-10" />
            </div>
          </li>
        ))}
      </ol>

      <div className="border-t-2 border-black pt-14">
        <h3 className="text-[28px]! font-black! tracking-[-0.03em]! md:text-[32px]!">Y para quien vive en las salas</h3>
        <ul className="mt-8 grid gap-px border border-black bg-black sm:grid-cols-2 lg:grid-cols-3">
          {MORE.map((m) => (
            <li key={m.tag} className="bg-white p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#c42e00]">{`// ${m.tag}`}</p>
              <p className="mt-2.5 text-base leading-normal">{m.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
