import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { AuthProvider, useAuth } from "./auth-context"
import { authService } from "./auth-service"
import { PlayerProvider, usePlayer } from "./player-context"
import { errorMessage, loadFailed, toast, TOAST_EVENT, type ToastDetail } from "./toast"

const jwt = (role: string) => `h.${btoa(JSON.stringify({ sub: "cuenta", roles: [role], exp: Date.now() / 1000 + 900 }))}.f`

test("rol, cuenta y pantalla de inicio salen del token", () => {
  const roles = ["ROLE_ADMIN", "ROLE_PROMOTER", "ROLE_USER"].map((r) => authService.getRoleFromToken(jwt(r)))
  expect(roles).toEqual(["admin", "promoter", "user"])
  expect(roles.map(authService.getRedirectPath)).toEqual(["/admin/dashboard", "/promoter", "/feed"])
  expect(authService.getAccountIdFromToken(jwt("ROLE_USER"))).toBe("cuenta")
  expect([authService.getRoleFromToken("roto"), authService.getAccountIdFromToken("roto")]).toEqual(["user", ""])
})

describe("AuthProvider", () => {
  function Status() {
    const { isReady, isLoggedIn, role, login, logout } = useAuth()
    return (
      <>
        <p>{`${isReady ? "lista" : "cargando"} · ${isLoggedIn ? role : "sin sesión"}`}</p>
        <button onClick={() => login(jwt("ROLE_PROMOTER"))}>Entrar</button>
        <button onClick={logout}>Salir</button>
      </>
    )
  }

  beforeEach(() => vi.stubGlobal("fetch", async () => new Response(null, { status: 401 })))

  test("no dice que no hay sesión hasta saberlo; después se entra y se sale", async () => {
    localStorage.setItem("gresk_token", "de una versión antigua")
    const user = userEvent.setup()
    render(<AuthProvider><Status /></AuthProvider>)
    expect(screen.getByText("cargando · sin sesión")).toBeVisible()
    expect(await screen.findByText("lista · sin sesión")).toBeVisible()
    expect(localStorage.getItem("gresk_token")).toBeNull()

    await user.click(screen.getByText("Entrar"))
    expect(screen.getByText("lista · promoter")).toBeVisible()
    await user.click(screen.getByText("Salir"))
    await waitFor(() => expect(screen.getByText("lista · sin sesión")).toBeVisible())
  })
})

test("tocar al artista que suena lo para", async () => {
  function Player() {
    const { current, toggle, close } = usePlayer()
    const play = (artistId: string) => () => toggle({ artistId, name: artistId, embed: "" })
    return (
      <>
        <p>{current?.name ?? "nada"}</p>
        <button onClick={play("Ana")}>1</button>
        <button onClick={play("Bruma")}>2</button>
        <button onClick={close}>x</button>
      </>
    )
  }
  const user = userEvent.setup()
  render(<PlayerProvider><Player /></PlayerProvider>)
  const seen: string[] = []
  for (const button of ["1", "2", "2", "1", "x"]) {
    await user.click(screen.getByText(button))
    seen.push(document.querySelector("p")!.textContent)
  }
  expect(seen).toEqual(["Ana", "Bruma", "nada", "Ana", "nada"])
})

test("avisos: sin repetir el mismo seguido", () => {
  const heard: string[] = []
  const listen = (e: Event) => heard.push(`${(e as CustomEvent<ToastDetail>).detail.kind}: ${(e as CustomEvent<ToastDetail>).detail.message}`)
  window.addEventListener(TOAST_EVENT, listen)
  act(() => {
    toast.error("No va")
    toast.error("No va")
    toast.success("Guardado")
    toast.info("Ojo")
    loadFailed("las salas")()
  })
  window.removeEventListener(TOAST_EVENT, listen)
  expect(heard).toEqual(["error: No va", "success: Guardado", "info: Ojo", "error: No se pudieron cargar las salas. Recarga la página o inténtalo de nuevo."])
  expect([errorMessage(new Error("Roto")), errorMessage("raro", "Ups")]).toEqual(["Roto", "Ups"])
})
