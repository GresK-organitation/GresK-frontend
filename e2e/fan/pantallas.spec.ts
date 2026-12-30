import { expect, test, type Page } from "@playwright/test"
import { newFan, registerFan, signIn } from "../support/api"
import { expectAccessible } from "../support/axe"
import { API_URL } from "../support/env"

// Las de fan que no dependen de un dato propio, a 375 px y con una cuenta recién creada.
const SCREENS = [
  "/feed", "/explora", "/descubre", "/my-tickets", "/my-tickets/entradas", "/buscar", "/tendencias", "/creadores", "/my-events", "/journal", "/journal/new",
  "/journal/import", "/lists", "/perfil", "/perfil?tab=adn", "/perfil?tab=pasaporte", "/trabaja-con-nosotros",
]

/** Lo que se sale de la pantalla y no está dentro de una zona que se desliza. */
function overflowing(page: Page) {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth
    if (document.documentElement.scrollWidth <= width) return []
    const clipped = (el: Element | null): boolean => !!el && (getComputedStyle(el).overflowX !== "visible" || clipped(el.parentElement))
    return [...document.querySelectorAll("body *")]
      .filter((el) => el.getBoundingClientRect().right > width + 1 && !clipped(el.parentElement))
      .map((el) => `${el.tagName.toLowerCase()}.${el.className}`)
  })
}

async function expectFits(page: Page, screen: string) {
  await page.goto(screen)
  await expect(page.getByRole("heading").first()).toBeVisible()
  // Da tiempo a los datos. Si la red no llega a callarse, se mira lo que haya.
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {})
  expect.soft(await overflowing(page), `Se sale en ${screen}`).toEqual([])
  await expectAccessible(page, screen)
}

async function enter(page: Page) {
  const fan = newFan()
  await registerFan(page.request, fan)
  return signIn(page, fan)
}

for (const screen of SCREENS) {
  test(`${screen} cabe en un móvil y no tiene faltas de accesibilidad`, async ({ page }) => {
    await enter(page)
    await expectFits(page, screen)
  })
}

test("la ficha de un concierto cabe en un móvil y no tiene faltas de accesibilidad", async ({ page }) => {
  await enter(page)
  const { content } = await (await page.request.get(`${API_URL}/api/v1/events?size=1`)).json()
  await expectFits(page, `/events/${content[0].id}`)
})

test("la ficha de un artista cabe en un móvil y no tiene faltas de accesibilidad", async ({ page }) => {
  const headers = { Authorization: `Bearer ${await enter(page)}` }
  const { content } = await (await page.request.get(`${API_URL}/api/v1/discovery/artists?size=1`, { headers })).json()
  await expectFits(page, `/descubre/${content[0].artistId}`)
})
