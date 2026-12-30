import { expect, test } from "vitest"
import { endOfDay, toDateInput, toInstant } from "./date-input"

test("la hora escrita es la del reloj local", () => {
  const instant = new Date(toInstant("2027-07-05", "10:30"))
  expect(instant.getHours()).toBe(10)
  expect(instant.getMinutes()).toBe(30)
  expect(new Date(toInstant("2027-07-05")).getHours()).toBe(12)
})

test("ida y vuelta conservan el día, también al final", () => {
  for (const day of ["2027-01-01", "2027-03-28", "2027-07-05", "2027-12-31"]) {
    expect(toDateInput(toInstant(day))).toBe(day)
    expect(toDateInput(toInstant(day, "00:00"))).toBe(day)
    expect(toDateInput(endOfDay(day))).toBe(day)
  }
})
