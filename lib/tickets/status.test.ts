import { test } from "node:test"
import assert from "node:assert/strict"
import { isSold, scanRejection, ticketNotice } from "./status.ts"

test("solo valen las entradas pagadas y no anuladas", () => {
  assert.deepEqual(["PENDING_PAYMENT", "PURCHASED", "USED", "CANCELLED"].filter((status) => isSold({ status })), ["PURCHASED", "USED"])
})

test("se avisa del pago en curso y de la anulada, no de un intento sin pagar", () => {
  assert.equal(ticketNotice({ status: "PENDING_PAYMENT", qrCode: null }), "Pago en curso")
  assert.equal(ticketNotice({ status: "CANCELLED", qrCode: "abc" }), "Cancelada")
  assert.equal(ticketNotice({ status: "CANCELLED", qrCode: null }), null)
  assert.equal(ticketNotice({ status: "PURCHASED", qrCode: "abc" }), null)
})

test("motivo del rechazo en la puerta", () => {
  assert.equal(scanRejection(409, "TICKET_ALREADY_USED"), "already-used")
  assert.equal(scanRejection(409, "TICKET_CANCELLED"), "cancelled")
  assert.equal(scanRejection(409, "TICKET_PENDING_PAYMENT"), "pending")
  assert.equal(scanRejection(404, "TICKET_NOT_FOUND"), "not-found")
  assert.equal(scanRejection(400, "INVALID_PARAMETER"), "not-found")
  assert.equal(scanRejection(409), "error")
  assert.equal(scanRejection(500), "error")
})
