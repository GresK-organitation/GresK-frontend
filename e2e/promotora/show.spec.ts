import { randomUUID } from "node:crypto"
import { expect, test } from "@playwright/test"
import { newFan, PROMOTER, registerFan, signIn, verifyVenue } from "../support/api"
import { expectAccessible } from "../support/axe"

test("una promotora crea un show, publica su evento y se puede ver a la venta", async ({ page, browser, request }) => {
  const id = randomUUID().slice(0, 8)
  const name = `Noche ${id}`
  await signIn(page, PROMOTER)

  await page.goto("/promoter")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await expectAccessible(page, "panel")

  // Datos básicos
  await page.goto("/promoter/new-event?new=1")
  const date = new Date(Date.now() + 30 * 24 * 3600_000).toLocaleDateString("en-CA")
  await page.getByLabel("Nombre del show").fill(name)
  await page.getByLabel("Fecha").fill(date)
  await page.getByLabel("Hora").fill("21:00")
  await page.getByRole("button", { name: "Crear producción" }).click()
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible()

  // Recinto nuevo, con su primer aforo
  await page.getByRole("button", { name: "Registrar nuevo recinto" }).click()
  await page.getByRole("button", { name: /añadir manualmente/ }).click()
  await page.getByLabel("Nombre", { exact: true }).fill(`Sala ${id}`)
  await page.getByLabel("Ciudad").fill("Barcelona")
  await page.getByLabel("Dirección").fill(`Carrer de prova ${id}`)
  await page.getByLabel("Latitud").fill("41.375")
  await page.getByLabel("Longitud").fill("2.169")
  await page.getByRole("button", { name: "Registrar", exact: true }).click()
  await page.getByLabel("Código").fill("PISTA")
  await page.getByLabel("Nombre", { exact: true }).fill("Pista")
  await page.getByLabel("Aforo máx.").fill("200")
  await page.getByRole("button", { name: "Añadir aforo" }).click()

  // Ficha pública: crea el evento en borrador
  await page.getByRole("button", { name: "Indie", exact: true }).click()
  await page.getByLabel("Precio de entrada (€)").fill("15")
  await page.getByLabel("Aforo a la venta").fill("150")
  await page.getByRole("button", { name: "Guardar ficha" }).click()
  await expect(page.getByRole("link", { name: /Ficha pública Borrador creado/ })).toBeVisible()

  // Viabilidad: sin ella no se puede abrir la venta
  await page.getByRole("button", { name: /Simulador de viabilidad/ }).click()
  await page.getByRole("button", { name: "Añadir coste" }).click()
  await page.getByLabel("Concepto").fill("Alquiler de la sala")
  await page.getByLabel("Importe").fill("500")
  await page.getByLabel("Precio medio de entrada (€)").fill("15")
  await page.getByRole("button", { name: "Calcular viabilidad" }).click()
  await expect(page.getByText("Punto de equilibrio")).toBeVisible()
  await expectAccessible(page, "crear producción")

  // El equipo de Gresk verifica la sala antes de que se pueda confirmar
  await verifyVenue(request, `Sala ${id}`)

  // De confirmada a la venta
  await page.getByRole("button", { name: /Ir a la producción/ }).click()
  await page.getByRole("button", { name: "Confirmar producción" }).click()
  await page.getByRole("button", { name: "Abrir venta" }).click()
  await expect(page.getByText("Siguiente paso: el día del show")).toBeVisible()
  await expectAccessible(page, "producción")

  await page.goto("/promoter/productions")
  await expect(page.getByText(name).first()).toBeVisible()
  await expectAccessible(page, "producciones")

  // Y un fan lo encuentra y puede comprar
  const visitor = await browser.newPage()
  const fan = newFan()
  await registerFan(visitor.request, fan)
  await signIn(visitor, fan)
  await visitor.goto("/buscar")
  await visitor.getByRole("textbox").fill(name)
  await visitor.getByRole("link", { name: new RegExp(name, "i") }).first().click()
  await expect(visitor.getByRole("button", { name: /Comprar entrada/ })).toBeVisible()
  await visitor.close()
})
