/** Origen de una dirección configurada, o nada si no está puesta. */
function originOf(url: string | undefined): string[] {
  return url && URL.canParse(url) ? [new URL(url).origin] : []
}

/**
 * Qué puede cargar la web y desde dónde. Las páginas se generan al compilar, así que Next necesita
 * `'unsafe-inline'` para sus propios scripts: un `nonce` obligaría a pintarlas en cada visita.
 */
export function contentSecurityPolicy(env: Record<string, string | undefined>, dev: boolean): string {
  const api = originOf(env.NEXT_PUBLIC_API_URL)
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : []), "https://plausible.io"],
    "style-src": ["'self'", "'unsafe-inline'"],
    // Carteles y fotos llegan de Cloudinary, Spotify y los medios de las noticias.
    "img-src": ["'self'", "data:", "blob:", "https:", ...api],
    "media-src": ["'self'", "blob:", "https:", ...api],
    "font-src": ["'self'"],
    "connect-src": [
      "'self'",
      ...api,
      "https://api.mapbox.com",
      "https://events.mapbox.com",
      "https://plausible.io",
      ...originOf(env.NEXT_PUBLIC_SENTRY_DSN),
      ...(dev ? ["ws:"] : []),
    ],
    // Mapbox dibuja el mapa en un worker creado al vuelo.
    "worker-src": ["'self'", "blob:"],
    "frame-src": ["https://open.spotify.com"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  }
  return Object.entries(directives).map(([name, values]) => `${name} ${values.join(" ")}`).join("; ")
}

export function securityHeaders(env: Record<string, string | undefined>, dev: boolean) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(env, dev) },
    // El navegador solo la tiene en cuenta por HTTPS: en local no cambia nada.
    { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // La cámara lee las entradas en puerta y la ubicación ordena lo cercano.
    { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=(), payment=(), usb=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  ]
}
