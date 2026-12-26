import type { Metadata } from "next"
import Link from "next/link"
import { LegalSection, LegalTable, LegalTitle } from "@/components/landing/legal"
import { COMPANY } from "@/lib/legal"

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Qué datos trata GresK, para qué, durante cuánto tiempo y cómo ejercer tus derechos.",
  alternates: { canonical: "/privacidad" },
}

const PURPOSES = [
  ["Encuestas de la portada", "Tus respuestas y, si lo dejas, tu correo", "Conocer qué necesitan el público y las promotoras, y contestarte", "Consentimiento", "[COMPLETAR: por ejemplo, 12 meses]"],
  ["Cuenta", "Nombre, correo, contraseña cifrada, ciudad, géneros, foto y descripción", "Darte acceso y mostrar tu perfil según tu configuración", "Contrato", "Mientras tengas la cuenta"],
  ["Entradas", "Conciertos, precio, código QR y acceso a la sala", "Gestionar la compra y dejarte entrar", "Contrato y obligaciones legales", "[COMPLETAR: plazo fiscal y mercantil]"],
  ["Diario, reseñas y recomendaciones", "Lo que escribes, subes, valoras, sigues o guardas", "Tu historial, tu ADN musical y las recomendaciones", "Contrato", "Hasta que lo borres o cierres la cuenta"],
  ["Conciertos cerca de ti", "Tu ubicación, solo si pulsas «usar mi ubicación»", "Ordenar los conciertos por cercanía", "Consentimiento", "No se guarda en tu perfil"],
  ["Panel de promotora", "Datos de contacto, contratos, facturas y firmantes que introduce cada promotora", "Prestarle el servicio de gestión", "Contrato", "Mientras dure el servicio y los plazos legales"],
  ["Seguridad", "Dirección IP y registros técnicos", "Evitar abusos y fallos", "Interés legítimo", "[COMPLETAR: plazo de los registros]"],
]

const PROCESSORS = [
  [COMPANY.hosting, "Alojamiento de la web, la aplicación y la base de datos", "[COMPLETAR]"],
  [COMPANY.mailProvider, "Correos que envía GresK (avisos, documentos)", "[COMPLETAR]"],
  ["Cloudinary", "Fotos, vídeos y documentos subidos", "[COMPLETAR: región y garantías]"],
  ["Google (Sheets)", "Respuestas de las encuestas de la portada", "[COMPLETAR: garantías]"],
  ["Google (Gmail y Calendar) y Microsoft (Outlook)", "Solo si una promotora conecta su cuenta: leer y enviar sus correos y sincronizar su calendario", "[COMPLETAR: garantías]"],
  ["Anthropic", "Solo si una promotora conecta su Gmail: clasificar y resumir los correos que marca con una etiqueta y proponer respuestas con inteligencia artificial", "Estados Unidos. [COMPLETAR: contrato de encargo y garantías]"],
  ["Mapbox", "Mapas: recibe tu IP y la zona que miras", "Estados Unidos. [COMPLETAR: garantías]"],
  ["Spotify", "Reproductor, solo cuando pulsas «escuchar»", "Suecia y otros países, según su política"],
  ["Sentry", "Avisos de fallos técnicos: qué ha fallado y en qué pantalla, sin tu cuenta ni tus datos", "Unión Europea. [COMPLETAR: contrato de encargo]"],
  ["Plausible", "Estadísticas de visitas de la portada, sin cookies ni perfiles", "Unión Europea"],
]

export default function PrivacyPage() {
  return (
    <>
      <LegalTitle
        title="Política de privacidad"
        intro="Qué datos tratamos, para qué, durante cuánto tiempo y qué puedes hacer con ellos. No vendemos tus datos ni mostramos publicidad."
      />

      <LegalSection title="Responsable">
        <ul>
          <li>{COMPANY.name}, con NIF/CIF {COMPANY.taxId}</li>
          <li>Domicilio: {COMPANY.address}</li>
          <li>Contacto para privacidad: {COMPANY.privacyEmail}</li>
        </ul>
        <p>
          Cuando una promotora guarda en el panel datos de otras personas (artistas, proveedores, firmantes), la responsable es
          la promotora y GresK los trata por encargo suyo.
        </p>
      </LegalSection>

      <LegalSection title="Qué datos, para qué y cuánto tiempo">
        <LegalTable
          caption="Finalidades del tratamiento"
          head={["Dónde", "Datos", "Para qué", "Base legal", "Conservación"]}
          rows={PURPOSES}
        />
        <p>Pasados esos plazos los borramos o los bloqueamos el tiempo que exija la ley.</p>
      </LegalSection>

      <LegalSection title="Correo con inteligencia artificial">
        <p>
          Las promotoras pueden conectar su cuenta de Gmail. En ese caso, GresK solo lee las conversaciones que ellas
          marcan con una etiqueta, y su contenido se envía a <strong>Anthropic</strong>, que actúa como encargada del
          tratamiento, para clasificarlas, resumirlas y proponer un borrador de respuesta. Nadie recibe una respuesta que la promotora no haya enviado, y no se toman decisiones
          automáticas sobre las personas que escriben.
        </p>
        <p>
          Si has escrito a una promotora que usa GresK, tu mensaje puede haberse tratado así. Puedes ejercer tus derechos ante
          ella o ante nosotros. La promotora puede desconectar su cuenta cuando quiera.
        </p>
        <p>
          El uso que hace GresK de los datos recibidos de las API de Google respeta la{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">
            política de datos de usuario de los servicios API de Google
          </a>
          , incluidos los requisitos de uso limitado.
        </p>
      </LegalSection>

      <LegalSection title="Quién más los recibe">
        <p>
          La promotora de un concierto ve cuántas entradas ha vendido y cuántas personas han entrado, pero no quiénes son. Tu perfil, tus reseñas y tus listas los ve quien
          permitas en tus ajustes. Además, trabajamos con estos proveedores:
        </p>
        <LegalTable caption="Proveedores" head={["Proveedor", "Para qué", "Dónde y con qué garantías"]} rows={PROCESSORS} />
      </LegalSection>

      <LegalSection title="Tus derechos">
        <p>
          Puedes pedir el acceso a tus datos, su rectificación, supresión, limitación o portabilidad, oponerte a su uso y retirar
          tu consentimiento en cualquier momento, sin que afecte a lo anterior. Escribe a {COMPANY.privacyEmail} indicando qué
          derecho quieres ejercer; contestamos en un mes como máximo.
        </p>
        <p>
          Si crees que no lo hemos hecho bien, puedes reclamar ante la{" "}
          <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">Agencia Española de Protección de Datos</a>.
        </p>
      </LegalSection>

      <LegalSection title="Menores">
        <p>GresK no se dirige a menores de 14 años. [COMPLETAR: confirmar la edad mínima de registro y de compra.]</p>
      </LegalSection>

      <LegalSection title="Cookies y cambios">
        <p>
          Lo que guardamos en tu navegador está en la <Link href="/cookies">página de cookies</Link>. Si esta política cambia de
          forma importante, avisaremos en la web antes de aplicarlo.
        </p>
      </LegalSection>
    </>
  )
}
