import { randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"
import { expect, test } from "@playwright/test"
import { createArtist, prepareTour, PROMOTER, signIn } from "../support/api"
import { expectAccessible } from "../support/axe"

test("una promotora organiza una gira, reparte el hotel y descarga el libro", async ({ page }) => {
  const id = randomUUID().slice(0, 8)
  const driver = `Conductora ${id}`
  const session = await signIn(page, PROMOTER)
  const artist = await createArtist(page.request, session)
  const date = new Date(Date.now() + 60 * 24 * 3600_000).toLocaleDateString("en-CA")
  const next = new Date(Date.now() + 61 * 24 * 3600_000).toLocaleDateString("en-CA")
  await prepareTour(page.request, session, artist, date)

  // Alguien del equipo
  await page.goto("/promoter/crew")
  await page.getByRole("button", { name: "+ Nueva persona" }).click()
  await page.getByLabel("Nombre").fill(driver)
  await page.getByLabel("Puesto").fill("Conductora")
  await expectAccessible(page, "alta de equipo")
  await page.getByRole("button", { name: "Añadir a mi equipo" }).click()
  await expect(page.getByText(driver)).toBeVisible()
  await expectAccessible(page, "equipo")

  // La gira toma sus fechas de la reserva elegida
  await page.goto("/promoter/tours/new")
  await page.getByLabel("Artista").selectOption({ label: artist })
  await page.getByRole("checkbox", { name: /Sala de la gira/ }).check()
  await expect(page.getByLabel("Empieza")).toHaveValue(date)
  await page.getByLabel("Nombre de la gira").fill(`Gira ${id}`)
  await page.getByLabel("Termina").fill(next)
  await expectAccessible(page, "gira nueva")
  await page.getByRole("button", { name: "Crear gira" }).click()

  // Grupo, con una necesidad
  await expect(page.getByRole("heading", { level: 1, name: `Gira ${id}` })).toBeVisible()
  await page.getByRole("button", { name: "+ Añadir personas" }).click()
  await page.getByRole("checkbox", { name: /Músico de prueba/ }).check()
  await page.getByRole("checkbox", { name: new RegExp(driver) }).check()
  await page.getByRole("button", { name: "Añadir 2 personas" }).click()
  await page.getByRole("button", { name: "Abrir a Músico de prueba" }).click()
  await page.getByRole("button", { name: "+ Añadir necesidad" }).click()
  await page.getByLabel("Necesidad 1", { exact: true }).fill("Vegetariana")
  await expectAccessible(page, "persona de la gira")
  await page.getByRole("button", { name: "Guardar", exact: true }).click()
  await expect(page.getByText("1 necesidad")).toBeVisible()

  // Un trayecto, con todo el grupo dentro
  await page.getByRole("tab", { name: /Viajes/ }).click()
  await page.getByRole("button", { name: "+ Añadir trayecto" }).click()
  await page.getByLabel("Desde").fill("Barcelona")
  await page.getByLabel("Hasta").fill("València")
  await expectAccessible(page, "trayecto")
  await page.getByRole("button", { name: "Añadir trayecto", exact: true }).click()
  await expect(page.getByText("Va todo el grupo (2)")).toBeVisible()
  await expectAccessible(page, "viajes")

  // Hotel: una doble para los dos, repartida sola
  await page.getByRole("tab", { name: /Hoteles/ }).click()
  await page.getByRole("button", { name: "+ Añadir hotel" }).click()
  await page.getByLabel("Hotel", { exact: true }).fill("Hotel de prueba")
  await page.getByLabel("Salida").fill(next)
  await page.getByLabel("Precio por noche (EUR)").fill("80,50")
  await expectAccessible(page, "hotel")
  await page.getByRole("button", { name: "Añadir hotel", exact: true }).click()
  await expect(page.getByText("2 personas sin habitación")).toBeVisible()
  await page.getByRole("button", { name: "Repartir automáticamente" }).click()
  await expect(page.getByText(/ y /).filter({ hasText: driver })).toBeVisible()
  await expect(page.getByText("sin habitación")).toHaveCount(0)
  await expectAccessible(page, "hoteles")

  await page.getByRole("button", { name: "Más acciones de Hotel de prueba" }).click()
  const csv = page.waitForEvent("download")
  await page.getByRole("menuitem", { name: "Descargar CSV para el hotel" }).click()
  expect(await readFile(await (await csv).path(), "utf8")).toContain(driver)

  await page.getByRole("tab", { name: /Contactos/ }).click()
  await expectAccessible(page, "contactos")
  await page.getByRole("tab", { name: /Fechas/ }).click()
  await expect(page.getByRole("checkbox", { name: /Sala de la gira/ })).toBeChecked()
  await expectAccessible(page, "fechas")

  // El libro lo junta todo
  await page.getByRole("tab", { name: "Libro de gira" }).click()
  await expect(page.getByRole("heading", { name: /Sala de la gira/ })).toBeVisible()
  await expect(page.getByText(/Barcelona → València/)).toBeVisible()
  await expect(page.getByText("Hotel de prueba")).toBeVisible()
  await expectAccessible(page, "libro de gira")
  const pdf = page.waitForEvent("download")
  await page.getByRole("button", { name: "Descargar PDF" }).click()
  expect((await readFile(await (await pdf).path())).subarray(0, 5).toString()).toBe("%PDF-")

  await page.goto("/promoter/tours")
  await expect(page.getByRole("link", { name: `Gira ${id}`, exact: true })).toBeVisible()
  await expectAccessible(page, "giras")
})
