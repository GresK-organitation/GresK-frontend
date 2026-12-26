import { apiError, publicFetch, request } from "./client"
import type {
  AdminAccount,
  AdminAccountFilters,
  LoginResult,
  RegisterPromoterPayload,
  RegisterPromoterResponse,
  RegisterUserPayload,
  RegisterUserResponse,
} from "./types/account"
import type { PageResponse } from "./types/page"
import { authService } from "@/lib/auth-service"

/**
 * POST /api/v1/auth/login
 * Devuelve el access token y lo que dice de la cuenta. El refresh token llega en una cookie que solo ve el navegador.
 */
export async function loginUser(email: string, password: string): Promise<LoginResult> {
  const res = await publicFetch("/api/v1/auth/login", {
    method: "POST",
    credentials: "include",
    body: JSON.stringify({ email, password }),
  })

  if (!res.ok) {
    throw await apiError(res, "Credenciales incorrectas")
  }

  const data = await res.json() as { token: string; expiresIn: number }
  const role    = authService.getRoleFromToken(data.token)
  const accountId = authService.getAccountIdFromToken(data.token)

  return { token: data.token, expiresIn: data.expiresIn, accountId, role }
}

/** La misma que exige el backend (`PasswordPolicy`), que además rechaza las más comunes. */
export const MIN_PASSWORD_LENGTH = 10

// ── Registro de usuario ──────────────────────────────────────────────────────

/**
 * Llama a POST /api/v1/auth/register/user con multipart/form-data.
 *
 * ⚠️ Spring @RequestPart("data") con @Valid requiere que la parte "data"
 * tenga Content-Type: application/json. Por eso se usa `new Blob([...], { type: "application/json" })`
 * en lugar de pasar el string directamente — si se pasara un string, Spring
 * lo recibiría como text/plain y respondería con 400.
 *
 * El Content-Type del request completo NO se establece manualmente para que
 * el navegador genere el boundary correcto automáticamente.
 */
export async function registerUser(
  payload: RegisterUserPayload,
  avatar?: File
): Promise<RegisterUserResponse> {
  const formData = new FormData();

  const cleanPayload = {
    ...payload,
    description: payload.description || "",
    musicGenres: payload.musicGenres || [],
  };

  formData.append(
    "data",
    new Blob([JSON.stringify(cleanPayload)], { type: "application/json" })
  );

  if (avatar) {
    formData.append("avatar", avatar);
  }

  const res = await publicFetch("/api/v1/auth/register/user", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw await apiError(res, "Error desconocido")
  }

  return res.json() as Promise<RegisterUserResponse>
}

// ── Registro de promotora ────────────────────────────────────────────────────

export async function registerPromoter(
  payload: RegisterPromoterPayload,
  logo?: File
): Promise<RegisterPromoterResponse> {
  const formData = new FormData()

  const cleanPayload = {
    ...payload,
    description: payload.description ?? "",
    musicalGenres: payload.musicalGenres ?? [],
    phone: payload.phone ?? null,
    website: payload.website ?? null,
  }

  formData.append(
    "data",
    new Blob([JSON.stringify(cleanPayload)], { type: "application/json" })
  )

  if (logo) {
    formData.append("logo", logo)
  }

  const res = await publicFetch("/api/v1/auth/register/promoter", {
    method: "POST",
    body: formData,
  })

  if (!res.ok) {
    throw await apiError(res, "Error desconocido")
  }

  return res.json() as Promise<RegisterPromoterResponse>
}

// ── Administración de cuentas ───────────────────────────────────────────────

async function listAccounts(path: string, { status, city, page = 0 }: AdminAccountFilters): Promise<PageResponse<AdminAccount>> {
  const params = new URLSearchParams({ page: String(page) })
  if (status) params.set("status", status)
  if (city)   params.set("city",   city)

  return request<PageResponse<AdminAccount>>(`${path}?${params}`, "No se pudo completar la acción")
}

// ── Promoters ────────────────────────────────────────────────────────────────

export function listPromoters(filters: AdminAccountFilters = {}): Promise<PageResponse<AdminAccount>> {
  return listAccounts("/api/v1/admin/promoters", filters)
}

export async function approvePromoter(id: string): Promise<void> {
  await request(`/api/v1/admin/account/${id}/approve`, "No se pudo completar la acción", "PATCH")
}

// ── Users ────────────────────────────────────────────────────────────────────

export function listUsers(filters: AdminAccountFilters = {}): Promise<PageResponse<AdminAccount>> {
  return listAccounts("/api/v1/admin/users", filters)
}

export async function suspendUser(id: string): Promise<void> {
  await request(`/api/v1/admin/account/${id}/suspend`, "No se pudo completar la acción", "PATCH")
}

export async function activateUser(id: string): Promise<void> {
  await request(`/api/v1/admin/promoter/${id}/active`, "No se pudo completar la acción", "PATCH")
}
