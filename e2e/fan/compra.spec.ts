import { expect, test } from "@playwright/test"
import { newFan, registerFan, signIn } from "../support/api"
import { expectAccessible } from "../support/axe"

// Uno de los conciertos que siembra el backend con el perfil dev.
const CONCERT = "Indie Rock Live Showcase"

test("un fan descubre un concierto, compra la entrada y la tiene en Mi Noche", async ({ page }) => {
  const fan = newFan()
  await registerFan(page.request, fan)
  await signIn(page, fan)

  await page.goto("/explora")
  await expectAccessible(page, "explora")
  await page.getByRole("link", { name: new RegExp(CONCERT, "i") }).first().click()

  await expect(page.getByRole("heading", { level: 1, name: CONCERT })).toBeVisible()
  await expectAccessible(page, "ficha del concierto")
  await page.getByRole("button", { name: /Comprar entrada/ }).click()

  await expect(page).toHaveURL(/\/my-tickets\//)
  // En la puerta el QR tiene que verse entero sin deslizar.
  await expect(page.getByRole("img", { name: /QR/i })).toBeInViewport({ ratio: 1 })
  await expectAccessible(page, "entrada")

  await page.goto("/my-tickets")
  await expect(page.getByText(CONCERT).first()).toBeVisible()
  await expectAccessible(page, "Mi Noche")

  // La ficha sabe que ya la tiene y no la vende dos veces.
  await page.goto("/explora")
  await page.getByRole("link", { name: new RegExp(CONCERT, "i") }).first().click()
  await expect(page.getByRole("link", { name: /Ver mi entrada/ })).toBeVisible()
})
