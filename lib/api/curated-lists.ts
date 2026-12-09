import { authedFetch, ApiException } from "./client"

// ── Enums ─────────────────────────────────────────────────────────────────────

export type ListVisibility = "PRIVATE" | "PUBLIC"
export type ListEntryType = "JOURNAL_ENTRY" | "VERIFIED_REVIEW"

// ── Value objects / Response shapes ────────────────────────────────────────────

export interface CuratedListItem {
  itemId: string
  entryType: ListEntryType
  entryId: string
  position: number
  addedAt: string
}

export interface CuratedListResponse {
  listId: string
  ownerId: string
  title: string
  description: string | null
  visibility: ListVisibility
  items: CuratedListItem[]
  createdAt: string
  updatedAt: string
}

// Paginación propia del módulo — mismos nombres de campo que lib/api/journal.ts
// (totalElements/totalPages), distinta de lib/api/events.ts.
export interface ListPageResponse<T> {
  content: T[]
  totalElements: number
  page: number
  size: number
  totalPages: number
}

// ── Request shapes ────────────────────────────────────────────────────────────

export interface CreateCuratedListRequest {
  title: string
  description?: string | null
  visibility?: ListVisibility
}

export interface UpdateCuratedListRequest extends CreateCuratedListRequest {
  visibility: ListVisibility
}

export interface AddListItemRequest {
  entryType: ListEntryType
  entryId: string
}

export interface ReorderListItemsRequest {
  itemIds: string[]
}

// ── API functions ─────────────────────────────────────────────────────────────

export async function createCuratedList(payload: CreateCuratedListRequest): Promise<CuratedListResponse> {
  const res = await authedFetch("/api/v1/lists", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al crear la lista")
  }
  return res.json()
}

export async function updateCuratedList(
  id: string,
  payload: UpdateCuratedListRequest,
): Promise<CuratedListResponse> {
  const res = await authedFetch(`/api/v1/lists/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al actualizar la lista")
  }
  return res.json()
}

export async function deleteCuratedList(id: string): Promise<void> {
  const res = await authedFetch(`/api/v1/lists/${id}`, { method: "DELETE" })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al borrar la lista")
  }
}

export async function getCuratedList(id: string): Promise<CuratedListResponse> {
  const res = await authedFetch(`/api/v1/lists/${id}`)
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Lista no encontrada")
  }
  return res.json()
}

export async function getMyLists(page = 0, size = 20): Promise<ListPageResponse<CuratedListResponse>> {
  const res = await authedFetch(`/api/v1/lists/mine?page=${page}&size=${size}`)
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar tus listas")
  }
  return res.json()
}

export async function getDiscoverLists(page = 0, size = 20): Promise<ListPageResponse<CuratedListResponse>> {
  const res = await authedFetch(`/api/v1/lists/discover?page=${page}&size=${size}`)
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar las listas públicas")
  }
  return res.json()
}

export async function addListItem(listId: string, payload: AddListItemRequest): Promise<CuratedListItem> {
  const res = await authedFetch(`/api/v1/lists/${listId}/items`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al añadir el elemento")
  }
  return res.json()
}

export async function removeListItem(listId: string, itemId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/lists/${listId}/items/${itemId}`, { method: "DELETE" })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al quitar el elemento")
  }
}

export async function reorderListItems(
  listId: string,
  payload: ReorderListItemsRequest,
): Promise<CuratedListResponse> {
  const res = await authedFetch(`/api/v1/lists/${listId}/items/reorder`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al reordenar la lista")
  }
  return res.json()
}

export async function followList(listId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/lists/${listId}/follow`, { method: "POST" })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al seguir la lista")
  }
}

export async function unfollowList(listId: string): Promise<void> {
  const res = await authedFetch(`/api/v1/lists/${listId}/follow`, { method: "DELETE" })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al dejar de seguir la lista")
  }
}

export async function getListFollowers(listId: string, page = 0, size = 20): Promise<ListPageResponse<string>> {
  const res = await authedFetch(`/api/v1/lists/${listId}/followers?page=${page}&size=${size}`)
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar los seguidores")
  }
  return res.json()
}

export async function getFollowingLists(page = 0, size = 20): Promise<ListPageResponse<CuratedListResponse>> {
  const res = await authedFetch(`/api/v1/users/me/following-lists?page=${page}&size=${size}`)
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiException(res.status, err.error ?? "Error al cargar las listas que sigues")
  }
  return res.json()
}
