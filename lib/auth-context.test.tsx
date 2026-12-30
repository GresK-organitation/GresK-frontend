import { act, render, screen } from "@testing-library/react"
import { beforeEach, expect, it, vi } from "vitest"

const session = vi.hoisted(() => ({
  currentToken: vi.fn<() => Promise<string | null>>(),
  onSessionChange: vi.fn<(notify: (token: string | null) => void) => () => void>(() => () => {}),
  startSession: vi.fn(),
  endSession: vi.fn(async () => {}),
}))
vi.mock("@/lib/api/session", async (original) => ({ ...(await original<object>()), ...session }))

const part = (value: object) => btoa(JSON.stringify(value))
const TOKEN = `${part({})}.${part({ sub: "cuenta-1", role: "ROLE_PROMOTER", accountId: "cuenta-1", exp: 4102444800 })}.firma`

/** El módulo pide la sesión al cargarse: cada prueba lo carga de nuevo. */
async function show() {
  vi.resetModules()
  const { AuthProvider, useAuth } = await import("./auth-context")
  function Probe() {
    const { isReady, isLoggedIn } = useAuth()
    return <p>{isReady ? (isLoggedIn ? "dentro" : "fuera") : "esperando"}</p>
  }
  expect(session.currentToken).toHaveBeenCalledTimes(1)
  return () => render(<AuthProvider><Probe /></AuthProvider>)
}

beforeEach(() => vi.clearAllMocks())

it("pide la sesión al cargar el código, antes de pintar nada", async () => {
  session.currentToken.mockResolvedValue(TOKEN)
  const mount = await show()
  mount()
  expect(screen.getByText("esperando")).toBeInTheDocument()
  expect(await screen.findByText("dentro")).toBeInTheDocument()
})

it("sin sesión termina la espera como visitante", async () => {
  session.currentToken.mockResolvedValue(null)
  const mount = await show()
  mount()
  expect(await screen.findByText("fuera")).toBeInTheDocument()
})

it("sigue los cambios de sesión posteriores", async () => {
  session.currentToken.mockResolvedValue(null)
  const mount = await show()
  mount()
  await screen.findByText("fuera")
  const notify = session.onSessionChange.mock.calls[0][0]
  act(() => notify(TOKEN))
  expect(screen.getByText("dentro")).toBeInTheDocument()
})
