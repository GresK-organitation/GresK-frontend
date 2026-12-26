import type { Metadata } from "next"
import Link from "next/link"
import { LegalSection, LegalTable, LegalTitle } from "@/components/landing/legal"
import { COMPANY } from "@/lib/legal"

export const metadata: Metadata = {
  title: "Cookies",
  description: "GresK solo usa una cookie, la que mantiene tu sesión abierta.",
  alternates: { canonical: "/cookies" },
}

export default function CookiesPage() {
  return (
    <>
      <LegalTitle
        title="Cookies"
        intro="GresK usa una sola cookie propia, la que mantiene tu sesión abierta. No hay cookies de publicidad ni de seguimiento, y por eso no te pedimos permiso con un aviso."
      />

      <LegalSection title="Cookie propia">
        <LegalTable
          caption="Cookies propias"
          head={["Nombre", "Para qué", "Duración", "Tipo"]}
          rows={[["gresk_refresh", "Mantener tu sesión iniciada. Solo existe si has entrado en tu cuenta.", "30 días sin usarse, o hasta que cierras sesión", "Técnica, necesaria"]]}
        />
      </LegalSection>

      <LegalSection title="Otros datos en tu navegador">
        <p>
          Guardamos en tu dispositivo, sin enviarlas a terceros, algunas preferencias que hacen más cómoda la aplicación: los
          filtros y la ciudad que has elegido, tus búsquedas recientes, los artistas que guardas o descartas, los avisos que
          cierras y los borradores que dejas a medias. Se borran al limpiar los datos del sitio en tu navegador.
        </p>
      </LegalSection>

      <LegalSection title="Servicios de terceros">
        <ul>
          <li>
            <strong>Spotify</strong>: al pulsar «escuchar» se abre su reproductor, que puede usar sus propias cookies. Si no lo
            pulsas, no se carga. Más información en su{" "}
            <a href="https://www.spotify.com/es/legal/cookies-policy/" target="_blank" rel="noopener noreferrer">política de cookies</a>.
          </li>
          <li><strong>Mapbox</strong>: los mapas guardan datos técnicos en tu navegador para cargar más rápido.</li>
          <li><strong>Plausible</strong>: cuenta las visitas de la portada sin cookies y sin identificar a nadie.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Cómo borrarlas">
        <p>
          Desde los ajustes de tu navegador puedes ver, bloquear y borrar las cookies. Si bloqueas la de sesión tendrás que
          entrar cada vez. Para cualquier duda, escribe a {COMPANY.privacyEmail} o lee la{" "}
          <Link href="/privacidad">política de privacidad</Link>.
        </p>
      </LegalSection>
    </>
  )
}
