import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, test, vi } from "vitest"
import { es } from "./content/es"
import { PromoterSurvey } from "./promoter-survey"

const send = vi.fn<typeof fetch>()
const answers = () => JSON.parse(send.mock.calls[0][1]!.body as string)
const submit = () => screen.getByRole("button", { name: /Enviar respuestas/ })

beforeEach(() => {
  send.mockReset().mockImplementation(async () => Response.json({ ok: true }))
  vi.stubGlobal("fetch", send)
  window.history.replaceState(null, "", "/?ref=sala-prueba")
})

test("no se puede enviar vacía", () => {
  render(<PromoterSurvey t={es.survey} lang="es" callUrl={null} />)
  expect(submit()).toBeDisabled()
})

test("envía lo elegido, con un máximo de tres funciones y la promotora del enlace", async () => {
  const user = userEvent.setup()
  render(<PromoterSurvey t={es.survey} lang="es" callUrl="https://agenda.test" />)

  await user.click(screen.getByRole("button", { name: "11–30" }))
  await user.click(screen.getByRole("button", { name: "Papel" }))
  await user.type(screen.getByLabelText(/qué es lo que más tiempo/i), "Las liquidaciones ")
  for (const name of ["Riders", "Modo evento", "Última hora"]) await user.click(screen.getByRole("button", { name }))
  expect(screen.getByRole("button", { name: "Correo con IA" })).toBeDisabled()
  await user.click(screen.getByRole("button", { name: "Riders" }))
  expect(screen.getByText("Elegidas: 2 / 3")).toBeVisible()
  await user.click(screen.getAllByRole("button", { name: "Sí" })[0])
  await user.type(screen.getByLabelText(/Cuéntanos qué necesitas/), "Merchandising")
  await user.click(submit())

  expect(await screen.findByRole("status")).toHaveTextContent("Gracias")
  expect(screen.getByRole("link", { name: /Reservar una llamada/ })).toHaveAttribute("href", "https://agenda.test")
  expect(answers()).toMatchObject({
    audience: "promotora", shows: "11–30", tools: ["Papel"], pain: "Las liquidaciones", features: ["Modo evento", "Última hora"],
    wantsFeature: "Sí", featureIdea: "Merchandising", email: "", privacyAccepted: false, website: "", ref: "sala-prueba",
  })
})

test("dejar el correo exige aceptar la política de privacidad", async () => {
  const user = userEvent.setup()
  render(<PromoterSurvey t={es.survey} lang="es" callUrl={null} />)
  const privacy = screen.getByRole("checkbox", { name: /política de privacidad/ })
  expect(screen.getByRole("link", { name: "política de privacidad" })).toHaveAttribute("href", "/privacidad")
  expect(privacy).not.toBeRequired()

  await user.click(screen.getByRole("button", { name: "Más de 80" }))
  await user.type(screen.getByLabelText(/Tu correo/), "ana@promotora.test")
  expect(privacy).toBeRequired()
  await user.click(submit())
  expect(send).not.toHaveBeenCalled()

  await user.click(privacy)
  await user.click(submit())
  expect(await screen.findByRole("status")).toBeVisible()
  expect(answers()).toMatchObject({ email: "ana@promotora.test", privacyAccepted: true })
})

test("si falla, dice por qué y conserva lo escrito", async () => {
  send.mockImplementationOnce(async () => Response.json({ error: "Ahora mismo no podemos recoger respuestas." }, { status: 503 }))
    .mockImplementationOnce(async () => { throw new TypeError("Failed to fetch") })
  const user = userEvent.setup()
  render(<PromoterSurvey t={es.survey} lang="es" callUrl={null} />)
  await user.type(screen.getByLabelText(/qué es lo que más tiempo/i), "El papeleo")

  await user.click(submit())
  expect(await screen.findByRole("alert")).toHaveTextContent("no podemos recoger respuestas")
  await user.click(submit())
  expect(await screen.findByText(/No hay conexión/)).toBeVisible()
  expect(screen.getByLabelText(/qué es lo que más tiempo/i)).toHaveValue("El papeleo")
})
