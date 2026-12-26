import { expect, test } from "@playwright/test"
import { newFan } from "../support/api"
import { expectAccessible } from "../support/axe"

test("una fan se registra, sale y vuelve a entrar", async ({ page }) => {
  const fan = newFan()
  const next = page.getByRole("button", { name: /Siguiente/ })

  await page.goto("/registro")
  await expect(next).toBeDisabled()
  await page.getByLabel("Nombre").fill("Ana")
  await page.getByLabel("Correo electrónico").fill(fan.email)
  await page.getByLabel("Contraseña").fill(fan.password)
  await expect(next).toBeEnabled()
  await expectAccessible(page, "registro, datos")
  await next.click()
  await page.getByRole("button", { name: "Barcelona" }).click()
  await expect(next).toBeEnabled()
  await expectAccessible(page, "registro, ciudad")
  await next.click()
  await page.getByRole("button", { name: "Indie" }).click()
  await expect(next).toBeEnabled()
  await expectAccessible(page, "registro, géneros")
  await next.click()
  await page.getByLabel("Sobre ti").fill("Vivo pegada a la Sala Apolo.")
  await expectAccessible(page, "registro, perfil")
  await page.getByRole("button", { name: /Entrar a GresK/ }).click()

  await expect(page).toHaveURL("/feed")
  await expect(page.getByRole("link", { name: "Mi Noche" })).toBeVisible()
  await expectAccessible(page, "inicio")

  // La sesión sobrevive a recargar y termina al salir.
  await page.reload()
  await expect(page.getByRole("link", { name: "Mi Noche" })).toBeVisible()
  await page.goto("/")
  await page.getByRole("button", { name: "Salir" }).click()

  await page.getByRole("button", { name: "Entrar" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Correo electrónico").fill(fan.email)
  await dialog.getByLabel("Contraseña").fill("No-es-esta-clave")
  await expectAccessible(page, "entrar")
  await dialog.getByRole("button", { name: "Iniciar sesión" }).click()
  await expect(dialog.getByRole("alert")).toBeVisible()
  await dialog.getByLabel("Contraseña").fill(fan.password)
  await dialog.getByRole("button", { name: "Iniciar sesión" }).click()
  await expect(page).toHaveURL("/feed")
})
