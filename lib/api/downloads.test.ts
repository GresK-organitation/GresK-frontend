import { beforeEach, expect, test, vi } from "vitest"
import { downloadContractPdf } from "./contract"
import { downloadAttachment } from "./email"
import { downloadExpenseDocument } from "./expense"
import { downloadInvoicePdf } from "./finance"
import { downloadRoomingListCsv, downloadTourBookPdf } from "./logistics"
import { downloadRiderPdf } from "./rider"
import { startSession } from "./session"
import { getTicketQrImage } from "./ticket"

let clicked: { href: string; download: string }[]

beforeEach(() => {
  startSession("token")
  clicked = []
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    clicked.push({ href: this.href, download: this.download })
  })
  // jsdom no trae estas dos
  URL.createObjectURL = vi.fn(() => "blob:pdf")
  URL.revokeObjectURL = vi.fn()
})

const reply = (response: () => Response) => vi.stubGlobal("fetch", async () => response())

test.each([
  ["contrato", () => downloadContractPdf("c", "CT-2027-1"), "contrato-CT-2027-1.pdf"],
  ["rider", () => downloadRiderPdf("r"), "rider-r.pdf"],
  ["factura", () => downloadInvoicePdf({ id: "f", invoiceNumber: "INV-2027-1" }), "INV-2027-1.pdf"],
  ["libro de gira", () => downloadTourBookPdf("g"), "libro-de-gira-g.pdf"],
  ["reparto de habitaciones", () => downloadRoomingListCsv("h"), "habitaciones-h.csv"],
])("el fichero de un %s se guarda con su nombre y se libera la memoria", async (_, download, name) => {
  reply(() => new Response("%PDF"))
  await download()
  expect(clicked).toEqual([{ href: "blob:pdf", download: name }])
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:pdf")
})

test.each([
  ["adjunto de un correo", () => downloadAttachment("a")],
  ["documento de un gasto", () => downloadExpenseDocument("s", "g")],
])("un %s se abre con la dirección firmada y no deja el enlace en la página", async (_, download) => {
  reply(() => Response.json({ url: "https://s3.test/x" }))
  await download()
  expect(clicked[0].href).toBe("https://s3.test/x")
  expect(document.querySelector("a")).toBeNull()
})

test("si el PDF falla no se descarga nada", async () => {
  reply(() => new Response(null, { status: 409 }))
  await expect(downloadContractPdf("c", "1")).rejects.toThrow("Error al descargar PDF")
  await expect(downloadRiderPdf("r")).rejects.toThrow("Error al descargar PDF")
  await expect(downloadInvoicePdf({ id: "f", invoiceNumber: "1" })).rejects.toThrow("Error al descargar el PDF")
  await expect(downloadTourBookPdf("g")).rejects.toThrow("Error al descargar el PDF")
  expect(clicked).toEqual([])
})

test("el QR de una entrada llega como imagen", async () => {
  reply(() => new Response("png"))
  expect(await getTicketQrImage("t")).toBe("blob:pdf")
})
