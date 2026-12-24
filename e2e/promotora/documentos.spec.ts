import { readFile } from "node:fs/promises"
import { expect, test, type Download } from "@playwright/test"
import { createArtist, PROMOTER, signIn } from "../support/api"
import { expectAccessible } from "../support/axe"

async function expectPdf(download: Download) {
  expect(download.suggestedFilename()).toMatch(/\.pdf$/)
  const file = await readFile(await download.path())
  expect(file.subarray(0, 5).toString()).toBe("%PDF-")
  expect(file.length).toBeGreaterThan(2_000)
}

test("una promotora genera un contrato y lo descarga en PDF", async ({ page }) => {
  const artist = await createArtist(page.request, await signIn(page, PROMOTER))
  await page.goto("/promoter/contracts/new")

  await page.getByLabel("Artista (opcional)").selectOption({ label: artist })
  const party = page.getByLabel("Nombre o razón social")
  await expect(party.first()).toHaveValue(artist)
  // La primera vez pide los datos de la empresa; después ya los tiene.
  await expect(page.getByRole("button", { name: "Guardar mis datos" }).or(page.getByRole("link", { name: "Cambiar mis datos y mi marca" }))).toBeVisible()
  if ((await party.count()) > 1) {
    await party.last().fill("Promotora de prueba SL")
    await page.getByRole("button", { name: "Guardar mis datos" }).click()
    await expect(page.getByRole("link", { name: "Cambiar mis datos y mi marca" })).toBeVisible()
  }
  await expectAccessible(page, "contrato, partes")

  await page.getByRole("button", { name: "Siguiente →" }).click()
  await page.getByLabel("Recinto").fill("Sala de prueba")
  await page.getByLabel("Fecha", { exact: true }).fill("2030-05-10")
  await page.getByLabel("Hora").fill("21:00")
  await page.getByLabel("Caché", { exact: true }).fill("1200")
  await page.getByRole("button", { name: "50 % + 50 %" }).click()
  await expectAccessible(page, "contrato, condiciones")

  await page.getByRole("button", { name: "Siguiente →" }).click()
  await expect(page.getByText("Así quedará")).toBeVisible()
  await expectAccessible(page, "contrato, revisión")
  await page.getByRole("button", { name: "Crear borrador" }).click()

  await expect(page).toHaveURL(/\/promoter\/contracts\/[0-9a-f-]{36}/)
  await page.getByRole("button", { name: /Más/ }).first().click()
  const download = page.waitForEvent("download")
  await page.getByRole("menuitem", { name: "Descargar PDF" }).click()
  await expectPdf(await download)
  await expectAccessible(page, "contrato")
})

test("una promotora genera un rider desde una plantilla y lo descarga en PDF", async ({ page }) => {
  const artist = await createArtist(page.request, await signIn(page, PROMOTER))
  await page.goto("/promoter/riders/new")
  await page.getByLabel("Artista").selectOption({ label: artist })
  await page.getByRole("radio", { name: /Plantilla · Banda/ }).check()
  await expectAccessible(page, "rider nuevo")
  await page.getByRole("button", { name: "Crear rider" }).click()

  await expect(page).toHaveURL(/\/promoter\/riders\/[0-9a-f-]{36}\/edit/)
  await expect(page.getByLabel("Nombre del rider")).toHaveValue(new RegExp(artist))
  await page.getByRole("button", { name: /Más/ }).first().click()
  const download = page.waitForEvent("download")
  await page.getByRole("menuitem", { name: "Descargar PDF" }).click()
  await expectPdf(await download)
  await expectAccessible(page, "rider")
})
