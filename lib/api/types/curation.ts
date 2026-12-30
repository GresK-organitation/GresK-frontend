export type ListVisibility = "PRIVATE" | "PUBLIC"

export type ListEntryType = "JOURNAL_ENTRY" | "VERIFIED_REVIEW"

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
