/**
 * Límite de usos por clave en una ventana de tiempo, en la memoria de este proceso: al reiniciar empieza de
 * cero y, con varias instancias, cada una lleva su cuenta. Devuelve si este uso cabe.
 */
export function rateLimiter(max: number, windowMs: number): (key: string) => boolean {
  const uses = new Map<string, number[]>()
  return (key) => {
    const since = Date.now() - windowMs
    for (const [k, times] of uses) if (times[times.length - 1] <= since) uses.delete(k)
    const recent = (uses.get(key) ?? []).filter((t) => t > since)
    if (recent.length >= max) return false
    uses.set(key, [...recent, Date.now()])
    return true
  }
}
