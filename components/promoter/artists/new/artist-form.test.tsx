import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, expect, test, vi } from "vitest"
import { ApiError } from "@/lib/api/client"
import type { SavedArtist } from "@/lib/api/types/artist"
import { ArtistForm } from "./artist-form"
import { EMPTY_DRAFT, toDraft } from "./draft"

const push = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }))

const saved: SavedArtist = {
  name: "Mourn", origin: "Vic, ES", genres: ["PUNK"], bio: "Bio", status: "confirmed", fee: "900 €", contact: "m@example.com",
  socialSpotify: "", socialInstagram: "", followers: "", tags: ["fiable"], spotifyArtistId: "", spotifyName: "", spotifyImageUrl: "",
  spotifyGenres: [], photoUrl: "https://res.cloudinary.com/demo/image/upload/a.jpg",
}

beforeEach(() => push.mockReset())

test("al editar parte de lo guardado, aunque la ciudad no esté en la lista, y manda la ficha entera", async () => {
  const save = vi.fn().mockResolvedValue(undefined)
  render(<ArtistForm initial={toDraft(saved)} save={save} submitLabel="Guardar cambios" />)
  expect(screen.getByLabelText("Ciudad / Origen")).toHaveValue("Vic, ES")

  const name = screen.getByLabelText("Nombre artístico")
  await userEvent.clear(name)
  await userEvent.type(name, "Mourn Duo")
  await userEvent.click(screen.getByRole("button", { name: /Guardar cambios/ }))

  expect(save).toHaveBeenCalledWith(expect.objectContaining({ name: "Mourn Duo", contact: "m@example.com", tags: ["fiable"], imageFile: null }))
  await waitFor(() => expect(push).toHaveBeenCalledWith("/promoter/artists"))
})

test("un error se enseña y no saca del formulario", async () => {
  const save = vi.fn().mockRejectedValue(new ApiError(409, "Ya tienes otro artista vinculado a este perfil de Spotify."))
  render(<ArtistForm initial={toDraft(saved)} save={save} submitLabel="Guardar cambios" />)
  await userEvent.click(screen.getByRole("button", { name: /Guardar cambios/ }))
  expect(await screen.findByRole("alert")).toHaveTextContent("Ya tienes otro artista")
  expect(push).not.toHaveBeenCalled()
})

test("vacío no se puede guardar", () => {
  render(<ArtistForm initial={EMPTY_DRAFT} save={vi.fn()} submitLabel="Guardar artista" />)
  expect(screen.getByRole("button", { name: /Guardar artista/ })).toBeDisabled()
})
