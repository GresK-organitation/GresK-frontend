import { expect, test } from "@playwright/test"
import { expectAccessible } from "./support/axe"
import { SHEET_URL } from "./support/env"

test("una promotora contesta la encuesta y la respuesta llega a la hoja", async ({ page, request }) => {
  await page.goto("/?ref=sala-e2e")
  await expect(page).toHaveTitle("GresK · La música en directo, por sus dos lados")
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /^http:\/\/localhost:3100\/opengraph-image/)
  await expectAccessible(page, "landing")

  await page.getByRole("button", { name: "11–30" }).click()
  await page.getByRole("button", { name: "WhatsApp" }).click()
  await page.getByLabel(/Qué es lo que más tiempo/i).fill("Las liquidaciones")
  await page.getByRole("button", { name: "Riders", exact: true }).click()
  await page.getByLabel(/Tu correo/).fill("hola@promotora.test")

  const send = page.getByRole("button", { name: /Enviar respuestas/ })
  await send.click()
  await expect(send).toBeVisible() // sin aceptar la privacidad no se envía
  await page.getByRole("checkbox", { name: /política de privacidad/ }).check()
  await send.click()
  await expect(page.getByText("Gracias. Te escribimos esta semana.")).toBeVisible()

  const rows = await (await request.get(SHEET_URL)).json()
  expect(rows.at(-1)).toMatchObject({
    ref: "sala-e2e", shows: "11–30", tools: ["WhatsApp"], pain: "Las liquidaciones", email: "hola@promotora.test", privacyAccepted: true,
  })
})

for (const [path, title] of [["/aviso-legal", "Aviso legal"], ["/privacidad", "Política de privacidad"], ["/cookies", "Cookies"]]) {
  test(`${path} se lee y está enlazada en el pie`, async ({ page }) => {
    await page.goto("/")
    await page.getByRole("navigation", { name: "Información legal" }).locator(`a[href="${path}"]`).click()
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible()
    await expectAccessible(page, path)
  })
}
