import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, test, vi } from "vitest"
import { ca } from "./content/ca"
import { es } from "./content/es"
import { LandingSurveys } from "./landing-surveys"

const send = vi.fn<typeof fetch>()
const open = (url: string) => window.history.replaceState(null, "", url)
const tab = (name: RegExp) => screen.getByRole("tab", { name })
const fan = () => within(screen.getByRole("tabpanel", { name: /Voy a conciertos/ }))

beforeEach(() => {
  send.mockReset().mockImplementation(async () => Response.json({ ok: true }))
  vi.stubGlobal("fetch", send)
})

test.each([
  ["/", /Voy a conciertos/],
  ["/?ref=sala-prueba", /Soy promotora/],
  ["/#opinion-promotora", /Soy promotora/],
  ["/?ref=instagram#opinion-publico", /Voy a conciertos/],
])("%s abre la encuesta que toca", (url, name) => {
  open(url)
  render(<LandingSurveys t={es.survey} lang="es" callUrl={null} />)
  expect(tab(name)).toHaveAttribute("aria-selected", "true")
})

test("cambiar de encuesta deja el enlace listo para compartir y no borra lo escrito", async () => {
  open("/")
  const user = userEvent.setup()
  render(<LandingSurveys t={es.survey} lang="es" callUrl={null} />)
  await user.type(fan().getByLabelText(/ir a más conciertos/), "Horarios")
  await user.click(tab(/Soy promotora/))
  expect(window.location.hash).toBe("#opinion-promotora")
  expect(screen.queryByRole("tabpanel", { name: /Voy a conciertos/ })).toBeNull()
  await user.keyboard("{ArrowLeft}")
  expect(tab(/Voy a conciertos/)).toHaveFocus()
  expect(fan().getByLabelText(/ir a más conciertos/)).toHaveValue("Horarios")
})

test("la del público: tres funciones como máximo, y una elegida no puede ser de las que no usaría", async () => {
  open("/")
  const user = userEvent.setup()
  render(<LandingSurveys t={es.survey} lang="es" callUrl={null} />)
  const most = within(fan().getByRole("group", { name: /3 funciones/ }))
  const unused = within(fan().getByRole("group", { name: /no usarías/ }))

  await user.click(unused.getByRole("button", { name: "Diario y listas" }))
  await user.click(unused.getByRole("button", { name: "Entradas en el móvil" }))
  for (const name of ["Descubrir artistas", "Diario y listas", "Ofertas de última hora"]) await user.click(most.getByRole("button", { name }))
  expect(most.getByRole("button", { name: "Reseñas de quien estuvo" })).toBeDisabled()
  expect(unused.queryByRole("button", { name: "Diario y listas" })).toBeNull()
  await user.click(fan().getByRole("button", { name: /Enviar respuestas/ }))

  expect(await fan().findByRole("status")).toHaveTextContent("Gracias")
  expect(JSON.parse(send.mock.calls[0][1]!.body as string)).toMatchObject({
    audience: "publico", features: ["Descubrir artistas", "Diario y listas", "Ofertas de última hora"], unused: ["Entradas en el móvil"], ref: null,
  })
})

test("en catalán se lee todo en catalán, pero se guarda en castellano y con su idioma", async () => {
  open("/ca")
  const user = userEvent.setup()
  render(<LandingSurveys t={ca.survey} lang="ca" callUrl={null} />)
  const survey = within(screen.getByRole("tabpanel", { name: /Vaig a concerts/ }))
  await user.click(survey.getByRole("button", { name: "Més de 10" }))
  await user.click(survey.getByRole("button", { name: "Potser" }))
  await user.click(survey.getByRole("button", { name: /Envia les respostes/ }))
  expect(await survey.findByRole("status")).toHaveTextContent("Gràcies")
  expect(JSON.parse(send.mock.calls[0][1]!.body as string)).toMatchObject({ lang: "ca", concerts: "Más de 10", wouldUse: "Quizá" })
})

test("todas las opciones tienen su texto en catalán", () => {
  open("/ca")
  render(<LandingSurveys t={ca.survey} lang="ca" callUrl={null} />)
  // Iguales en los dos idiomas: cifras y nombres propios.
  const same = /^([\d–]+( €)?|Excel \/ Sheets|WhatsApp|Riders)$/
  const translated = Object.values(ca.survey.options)
  const options = screen.getAllByRole("button", { hidden: true }).filter((b) => b.hasAttribute("aria-pressed")).map((b) => b.textContent!)
  expect(options.length).toBeGreaterThan(40)
  expect(options.filter((o) => !same.test(o) && !translated.includes(o))).toEqual([])
})
