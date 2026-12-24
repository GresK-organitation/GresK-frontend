import type { Metadata } from "next"
import Link from "next/link"
import { LegalSection, LegalTitle } from "@/components/landing/legal"
import { COMPANY } from "@/lib/legal"

export const metadata: Metadata = {
  title: "Aviso legal",
  description: "Quién está detrás de GresK y condiciones de uso de la web.",
  alternates: { canonical: "/aviso-legal" },
}

export default function LegalNoticePage() {
  return (
    <>
      <LegalTitle title="Aviso legal" intro="Quién está detrás de GresK y en qué condiciones se usa esta web." />

      <LegalSection title="Titular">
        <ul>
          <li>Titular: {COMPANY.name}</li>
          <li>NIF/CIF: {COMPANY.taxId}</li>
          <li>Domicilio: {COMPANY.address}</li>
          <li>Registro: {COMPANY.registry}</li>
          <li>Contacto: {COMPANY.email}</li>
        </ul>
      </LegalSection>

      <LegalSection title="Qué es GresK">
        <p>
          GresK es un servicio para la música en directo: una herramienta de gestión para promotoras y una aplicación para que
          el público descubra conciertos, compre entradas y guarde un diario de lo que ha visto.
        </p>
      </LegalSection>

      <LegalSection title="Uso de la web">
        <p>
          Al usar GresK te comprometes a dar datos ciertos, a cuidar tu contraseña y a no utilizar el servicio para fines
          ilícitos, para suplantar a otra persona ni para dañar su funcionamiento.
        </p>
        <p>
          Eres responsable de lo que publicas (reseñas, fotos, vídeos y listas). Podemos retirar contenido que vulnere la ley,
          los derechos de otras personas o estas condiciones. Cualquiera puede avisarnos de un contenido desde la propia
          aplicación o escribiendo a {COMPANY.email}.
        </p>
      </LegalSection>

      <LegalSection title="Entradas y conciertos">
        <p>
          Cada concierto lo organiza la promotora que figura en su ficha, que es quien responde de su celebración, de los
          cambios y de las devoluciones. [COMPLETAR: condiciones de compra, devolución y gastos de gestión.]
        </p>
      </LegalSection>

      <LegalSection title="Propiedad intelectual">
        <p>
          La marca, el diseño y el código de GresK son de su titular. Las fotos, carteles y textos de artistas, salas y
          promotoras son de quien los aporta. Lo que publicas sigue siendo tuyo: nos permites mostrarlo dentro de GresK
          mientras lo mantengas publicado.
        </p>
      </LegalSection>

      <LegalSection title="Responsabilidad y enlaces">
        <p>
          Trabajamos para que la información sea correcta y el servicio esté disponible, pero no podemos garantizar que nunca
          haya errores o interrupciones. No respondemos del contenido de las webs de terceros que enlazamos.
        </p>
      </LegalSection>

      <LegalSection title="Ley aplicable">
        <p>
          Se aplica la ley española. Si eres consumidor, puedes acudir a los juzgados de tu domicilio; en el resto de casos, a
          los de [COMPLETAR: ciudad]. Sobre tus datos personales, lee la <Link href="/privacidad">política de privacidad</Link>.
        </p>
      </LegalSection>
    </>
  )
}
