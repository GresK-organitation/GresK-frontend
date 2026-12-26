import { render, screen } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"
import { MobileTabBar } from "./mobile-tab-bar"

const session = { isReady: true, isLoggedIn: true, role: "user" as string | null }
let pathname = "/feed"
vi.mock("next/navigation", () => ({ usePathname: () => pathname }))
vi.mock("@/lib/auth-context", () => ({ useAuth: () => session }))

beforeEach(() => {
  Object.assign(session, { isReady: true, isLoggedIn: true, role: "user" })
  pathname = "/feed"
})

test("marca la pestaña de la pantalla en la que estás, también en las que cuelgan de ella", () => {
  pathname = "/journal/abc"
  render(<MobileTabBar />)
  expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual(["Inicio", "Explora", "Mi Noche", "Perfil"])
  expect(screen.getByRole("link", { current: "page" })).toHaveTextContent("Perfil")
})

test("sin sesión se puede explorar y lo demás invita a entrar", () => {
  Object.assign(session, { isLoggedIn: false, role: null })
  render(<MobileTabBar />)
  expect(screen.getByRole("link")).toHaveTextContent("Explora")
  expect(screen.getByRole("button", { name: "Entrar" })).toBeVisible()
})

test("no sale a la promotora ni donde el formulario ya tiene su barra", () => {
  session.role = "promoter"
  const { container, rerender } = render(<MobileTabBar />)
  expect(container).toBeEmptyDOMElement()
  session.role = "user"
  pathname = "/journal/new"
  rerender(<MobileTabBar />)
  expect(container).toBeEmptyDOMElement()
})
