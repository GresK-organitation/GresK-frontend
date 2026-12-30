import Script from "next/script"

/**
 * Visitas de la landing con Plausible: sin cookies ni datos personales. Solo se carga si
 * NEXT_PUBLIC_PLAUSIBLE_DOMAIN tiene el dominio dado de alta allí.
 */
export function Analytics() {
  const domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN
  if (!domain) return null
  return <Script src="https://plausible.io/js/script.js" data-domain={domain} strategy="lazyOnload" />
}
