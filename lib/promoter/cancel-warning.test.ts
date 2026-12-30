import { expect, test } from "vitest"
import { cancelWarning } from "./cancel-warning"

test("a la venta avisa de que hay que devolver las entradas", () => {
  expect(cancelWarning({ name: "Gira", status: "EN_VENTA" })).toMatch(/¿Cancelar «Gira»\?.*devolver lo pagado/)
  expect(cancelWarning({ name: "", status: "BORRADOR" })).toMatch(/¿Descartar esta producción\?/)
})
