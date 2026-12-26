/** Cuentas del control de precio de la promotora. Sin dependencias, para poder probarlas solas. */

/** "11,34" o "11.34" → 11.34. NaN si no es un número. */
export function parseAmount(text: string): number {
  const t = text.trim().replace(",", ".")
  return /^\d*\.?\d+$|^\d+\.$/.test(t) ? Number(t) : NaN
}

/** 11.5 → "11,5", para rellenar un campo editable. */
export const toInput = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",")

export const priceFromPercent = (base: number, percent: number) => Math.round(base * (100 - percent)) / 100

/** Porcentaje de rebaja con un decimal como mucho. */
export const percentFromPrice = (base: number, price: number) => Math.round((1 - price / base) * 1000) / 10

/** Una rebaja válida es mayor que 0 y menor que el original, ya redondeada a céntimos. */
export function isValidDiscount(base: number, price: number): boolean {
  const cents = Math.round(price * 100)
  return cents > 0 && cents < Math.round(base * 100)
}

/** Propuesta al abrir el control: un 20 % menos, a euros redondos si el precio lo permite. */
export function suggestedPrice(base: number): number {
  const round = Math.round(base * 0.8)
  return isValidDiscount(base, round) ? round : priceFromPercent(base, 20)
}

export const hoursBefore = (eventDate: string, hours: number) => new Date(new Date(eventDate).getTime() - hours * 3_600_000)
