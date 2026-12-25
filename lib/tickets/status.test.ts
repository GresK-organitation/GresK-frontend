import { expect, test } from "vitest"
import { isSold, scanRejection, ticketNotice } from "./status"

test("solo valen las entradas pagadas y no anuladas", () => {
  expect(["PENDING_PAYMENT", "PURCHASED", "USED", "CANCELLED"].filter((status) => isSold({ status }))).toEqual(["PURCHASED", "USED"])
})

test("se avisa del pago en curso y de la anulada, no de un intento sin pagar", () => {
  expect(ticketNotice({ status: "PENDING_PAYMENT", qrCode: null })).toBe("Pago en curso")
  expect(ticketNotice({ status: "CANCELLED", qrCode: "abc" })).toBe("Cancelada")
  expect(ticketNotice({ status: "CANCELLED", qrCode: "abc", refundPending: true })).toBe("Cancelada · te devolveremos el importe")
  expect(ticketNotice({ status: "CANCELLED", qrCode: null })).toBeNull()
  expect(ticketNotice({ status: "PURCHASED", qrCode: "abc" })).toBeNull()
})

test("motivo del rechazo en la puerta", () => {
  expect(scanRejection(409, "TICKET_ALREADY_USED")).toBe("already-used")
  expect(scanRejection(409, "TICKET_CANCELLED")).toBe("cancelled")
  expect(scanRejection(409, "TICKET_PENDING_PAYMENT")).toBe("pending")
  expect(scanRejection(409, "EVENT_DOORS_CLOSED")).toBe("doors-closed")
  expect(scanRejection(404, "TICKET_NOT_FOUND")).toBe("not-found")
  expect(scanRejection(400, "INVALID_PARAMETER")).toBe("not-found")
  expect(scanRejection(409)).toBe("error")
  expect(scanRejection(500)).toBe("error")
})
