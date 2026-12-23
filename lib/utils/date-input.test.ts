import assert from "node:assert/strict"
import { test } from "node:test"
import { endOfDay, toDateInput, toInstant } from "./date-input.ts"

test("la hora escrita es la del reloj local", () => {
  const instant = new Date(toInstant("2027-07-05", "10:30"))
  assert.equal(instant.getHours(), 10)
  assert.equal(instant.getMinutes(), 30)
  assert.equal(new Date(toInstant("2027-07-05")).getHours(), 12)
})

test("ida y vuelta conservan el día, también al final", () => {
  for (const day of ["2027-01-01", "2027-03-28", "2027-07-05", "2027-12-31"]) {
    assert.equal(toDateInput(toInstant(day)), day)
    assert.equal(toDateInput(toInstant(day, "00:00")), day)
    assert.equal(toDateInput(endOfDay(day)), day)
  }
})
