import { cache } from "react"
import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { Sparkles } from "lucide-react"
import { Navbar } from "@/components/navigation/navbar"
import { ShareCardButton } from "@/components/fan/profile/share-card-button"
import { getPublicMusicDnaCard } from "@/lib/api/musicdna"

interface Props {
  params: Promise<{ shareToken: string }>
}

/** Una sola petición para la página y sus metadatos. */
const getCard = cache((shareToken: string) => getPublicMusicDnaCard(shareToken).catch(() => null))

/** Lo que enseñan WhatsApp o Instagram al pegar el enlace. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const card = await getCard((await params).shareToken)
  if (!card) return { title: "ADN musical · GresK", robots: { index: false } }
  return {
    title: "ADN musical · GresK",
    description: card.summaryPhrase,
    openGraph: { title: "ADN musical · GresK", description: card.summaryPhrase, images: [card.imageUrl] },
  }
}

export default async function PublicMusicDnaCardPage({ params }: Props) {
  const { shareToken } = await params
  const card = await getCard(shareToken)

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="mx-auto flex max-w-lg flex-col items-center px-4 pb-16 pt-28 text-center md:px-8">
        {card ? (
          <>
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">ADN musical</p>
            <div className="relative mt-4 aspect-[3/4] w-full max-w-xs overflow-hidden rounded-3xl border border-gray-200 bg-gray-50">
              <Image src={card.imageUrl} alt="Carta de ADN musical" fill sizes="320px" className="object-cover" />
            </div>
            <p className="mt-6 text-2xl font-black text-black">{card.summaryPhrase}</p>
            <ShareCardButton shareToken={shareToken} text={card.summaryPhrase} />
          </>
        ) : (
          <div className="flex flex-col items-center rounded-3xl border border-gray-200 bg-gray-50 px-6 py-16">
            <Sparkles className="h-8 w-8 text-gray-400" />
            <h1 className="mt-4 text-xl font-black text-black">Esta carta ya no existe</h1>
            <p className="mt-2 max-w-sm text-sm font-medium text-gray-500">
              El enlace no es válido o ha caducado. Descubre tu propio ADN musical en GresK.
            </p>
          </div>
        )}

        <Link
          href="/"
          className="mt-8 rounded-full border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-black hover:border-black"
        >
          Descubre tu propio ADN musical
        </Link>
      </main>
    </div>
  )
}
