import { expect, test } from "@playwright/test"
import { expectAccessible } from "./support/axe"
import { SHEET_URL } from "./support/env"

test("una promotora contesta la encuesta y la respuesta llega a la hoja", async ({ page, request }) => {
  await page.goto("/?ref=sala-e2e")
  await expect(page).toHaveTitle("GresK · La música en directo, por sus dos lados")
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /^http:\/\/localhost:3100\/opengraph-image/)
  await expectAccessible(page, "landing")

  // El enlace que se manda a cada promotora abre ya su encuesta.
  const survey = page.getByRole("tabpanel", { name: /Soy promotora/ })
  await survey.getByRole("button", { name: "11–30" }).click()
  await survey.getByRole("button", { name: "WhatsApp" }).click()
  await survey.getByLabel(/Qué es lo que más tiempo/i).fill("Las liquidaciones")
  await survey.getByRole("button", { name: "Riders", exact: true }).click()
  await survey.getByLabel(/Tu correo/).fill("hola@promotora.test")

  const send = survey.getByRole("button", { name: /Enviar respuestas/ })
  await send.click()
  await expect(send).toBeVisible() // sin aceptar la privacidad no se envía
  await survey.getByRole("checkbox", { name: /política de privacidad/ }).check()
  await send.click()
  await expect(page.getByText("Gracias. Te escribimos esta semana.")).toBeVisible()

  const rows = await (await request.get(SHEET_URL)).json()
  expect(rows.find((r: { ref: string | null }) => r.ref === "sala-e2e")).toMatchObject({
    ref: "sala-e2e", shows: "11–30", tools: ["WhatsApp"], pain: "Las liquidaciones", email: "hola@promotora.test", privacyAccepted: true,
  })
})

test("el público recorre la app y contesta su encuesta", async ({ page, request }) => {
  await page.goto("/")
  await page.getByRole("link", { name: "Conocer la app" }).click()
  const app = page.getByRole("tablist", { name: "Pantallas de la app" })
  await expect(app.getByRole("tab", { name: "Explora" })).toHaveAttribute("aria-selected", "true")
  await app.getByRole("tab", { name: "Perfil" }).click()
  await expect(page.getByRole("heading", { name: "Tu historia en directo." })).toBeVisible()

  await page.getByRole("link", { name: "Dar mi opinión ↓" }).click()
  const survey = page.getByRole("tabpanel", { name: /Voy a conciertos/ })
  await survey.getByRole("button", { name: "4–10" }).click()
  await survey.getByRole("button", { name: "Descubrir artistas" }).first().click()
  await expectAccessible(page, "encuesta del público")
  await survey.getByRole("button", { name: /Enviar respuestas/ }).click()
  await expect(survey.getByText(/Gracias/)).toBeVisible()

  const rows = await (await request.get(SHEET_URL)).json()
  expect(rows.find((r: { audience: string }) => r.audience === "publico")).toMatchObject({ concerts: "4–10", features: ["Descubrir artistas"] })
})

for (const [path, title] of [["/aviso-legal", "Aviso legal"], ["/privacidad", "Política de privacidad"], ["/cookies", "Cookies"]]) {
  test(`${path} se lee y está enlazada en el pie`, async ({ page }) => {
    await page.goto("/")
    await page.getByRole("navigation", { name: "Información legal" }).locator(`a[href="${path}"]`).click()
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible()
    await expectAccessible(page, path)
  })
}
