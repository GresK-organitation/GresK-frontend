import { authedFetch, apiError } from "./client"
import { allPages, type PageResponse } from "./page"
import type { ContractLayout, ContractType, PaymentTerm } from "./contracts"

/** Plantilla de contrato: tipo, cláusulas en orden y valores por defecto. */
export interface BlueprintInput {
  type: ContractType
  name: string
  clauses: { title: string; content: string }[]
  paymentTerms: PaymentTerm[]
  jurisdiction: string | null
  layout: ContractLayout | null
}

export interface Blueprint extends BlueprintInput {
  id: string
  system: boolean
}

async function request<T>(path: string, method: string, failure: string, body?: unknown): Promise<T> {
  const res = await authedFetch(path, { method, ...(body !== undefined && { body: JSON.stringify(body) }) })
  if (!res.ok) {
    throw await apiError(res, failure)
  }
  return (res.status === 204 ? undefined : res.json()) as T
}

const BASE = "/api/v1/contract-blueprints"

/** Las de GresK primero y, después, las propias por nombre. */
export const getBlueprints = () =>
  allPages((page, size) => request<PageResponse<Blueprint>>(`${BASE}?page=${page}&size=${size}`, "GET", "Error al cargar las plantillas"))
export const getBlueprint = (id: string) => request<Blueprint>(`${BASE}/${id}`, "GET", "Plantilla no encontrada")
export const createBlueprint = (input: BlueprintInput) => request<Blueprint>(BASE, "POST", "No se pudo crear la plantilla", input)
export const updateBlueprint = (id: string, input: BlueprintInput) => request<Blueprint>(`${BASE}/${id}`, "PUT", "No se pudo guardar la plantilla", input)
export const deleteBlueprint = (id: string) => request<void>(`${BASE}/${id}`, "DELETE", "No se pudo borrar la plantilla")
