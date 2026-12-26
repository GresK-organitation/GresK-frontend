/**
 * Entre el valor de un `<input type="date">` ("2027-03-05", sin zona) y el instante que espera el backend.
 * Todo en la hora local del navegador: quien escribe las 10 quiere decir las 10 de su reloj.
 */
export function toInstant(date: string, time = "12:00"): string {
  return new Date(`${date}T${time}:00`).toISOString()
}

/** El final de ese día: para fechas límite, que incluyen el día entero. */
export function endOfDay(date: string): string {
  return new Date(`${date}T23:59:59`).toISOString()
}

/** El día local de un instante, para rellenar un `<input type="date">`. */
export function toDateInput(instant: string | Date): string {
  const d = new Date(instant)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
