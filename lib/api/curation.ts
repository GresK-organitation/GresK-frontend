import { request } from "./client"
import type {
  AddListItemRequest,
  CreateCuratedListRequest,
  CuratedListResponse,
  ReorderListItemsRequest,
  UpdateCuratedListRequest,
} from "./types/curation"
import type { PageResponse } from "./types/page"

export async function createCuratedList(payload: CreateCuratedListRequest): Promise<CuratedListResponse> {
  return request<CuratedListResponse>("/api/v1/lists", "Error al crear la lista", "POST", payload)
}

export async function updateCuratedList(
  id: string,
  payload: UpdateCuratedListRequest,
): Promise<CuratedListResponse> {
  return request<CuratedListResponse>(`/api/v1/lists/${id}`, "Error al actualizar la lista", "PUT", payload)
}

export async function deleteCuratedList(id: string): Promise<void> {
  await request(`/api/v1/lists/${id}`, "Error al borrar la lista", "DELETE")
}

export async function getCuratedList(id: string): Promise<CuratedListResponse> {
  return request<CuratedListResponse>(`/api/v1/lists/${id}`, "Lista no encontrada")
}

export async function getMyLists(page = 0, size = 20): Promise<PageResponse<CuratedListResponse>> {
  return request<PageResponse<CuratedListResponse>>(`/api/v1/lists/mine?page=${page}&size=${size}`, "Error al cargar tus listas")
}

export async function getDiscoverLists(page = 0, size = 20): Promise<PageResponse<CuratedListResponse>> {
  return request<PageResponse<CuratedListResponse>>(`/api/v1/lists/discover?page=${page}&size=${size}`, "Error al cargar las listas públicas")
}

export async function addListItem(listId: string, payload: AddListItemRequest): Promise<CuratedListResponse> {
  return request<CuratedListResponse>(`/api/v1/lists/${listId}/items`, "Error al añadir el elemento", "POST", payload)
}

export async function removeListItem(listId: string, itemId: string): Promise<void> {
  await request(`/api/v1/lists/${listId}/items/${itemId}`, "Error al quitar el elemento", "DELETE")
}

export async function reorderListItems(
  listId: string,
  payload: ReorderListItemsRequest,
): Promise<CuratedListResponse> {
  return request<CuratedListResponse>(`/api/v1/lists/${listId}/items/reorder`, "Error al reordenar la lista", "PUT", payload)
}

export async function followList(listId: string): Promise<void> {
  await request(`/api/v1/lists/${listId}/follow`, "Error al seguir la lista", "POST")
}

export async function unfollowList(listId: string): Promise<void> {
  await request(`/api/v1/lists/${listId}/follow`, "Error al dejar de seguir la lista", "DELETE")
}

export async function getListFollowers(listId: string, page = 0, size = 20): Promise<PageResponse<string>> {
  return request<PageResponse<string>>(`/api/v1/lists/${listId}/followers?page=${page}&size=${size}`, "Error al cargar los seguidores")
}

export async function getFollowingLists(page = 0, size = 20): Promise<PageResponse<CuratedListResponse>> {
  return request<PageResponse<CuratedListResponse>>(`/api/v1/users/me/following-lists?page=${page}&size=${size}`, "Error al cargar las listas que sigues")
}
