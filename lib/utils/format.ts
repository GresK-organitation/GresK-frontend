/**
 * Convierte un número a precio legible:
 *   195   → "195€"
 *   12.5  → "12.50€"
 *   null  → ""
 */
export function formatPrice(amount: number | null | undefined): string {
  if (amount == null) return ""
  const fixed = Number.isInteger(amount)
    ? amount.toString()
    : amount.toFixed(2)
  return `${fixed}€`
}
