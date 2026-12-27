/** Dirección pública de la web: enlaces canónicos, sitemap e imagen al compartir. */
export const SITE_URL = new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000")

/** Publica solo la landing, las encuestas y las páginas legales, sin backend (`next.config.ts` cierra el resto). */
export const LANDING_ONLY = process.env.NEXT_PUBLIC_LANDING_ONLY === "true"
