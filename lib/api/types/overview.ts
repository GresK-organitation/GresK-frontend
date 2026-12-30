export interface OverviewShow {
  id: string
  name: string
  status: string
  scheduledDate: string | null
  venueName: string | null
  confirmedCapacity: number | null
  venueId: string | null
  linkedEventId: string | null
}

export interface OverviewContract {
  id: string
  referenceNumber: string
  type: string
  status: string
  partyBName: string | null
  feeAmount: number | null
  feeCurrency: string | null
}

export interface OverviewEmail {
  id: string
  subject: string | null
  fromName: string | null
  fromAddress: string
  classification: string | null
  processingStatus: string
  receivedAt: string
}

export interface OverviewInstallment {
  id: string
  contractId: string
  purpose: string
  amount: number
  currency: string
  dueDate: string
  status: string
}

export interface ReadinessRequirement {
  key: string
  label: string
  done: boolean
  /** true = hace falta; false = recomendado (se avisa, no bloquea). */
  required: boolean
}

export interface ShowOverview {
  show: OverviewShow
  contracts: OverviewContract[]
  emails: OverviewEmail[]
  installments: OverviewInstallment[]
  rider: { requiredTotal: number; requiredUnconfirmed: number } | null
  tasks: { id: string; title: string; startAt: string | null }[]
  artists: string[]
  readiness: { nextStatus: string | null; requirements: ReadinessRequirement[] }
}

export interface UnassignedQueue {
  emails: OverviewEmail[]
  contracts: OverviewContract[]
  emailCount: number
  contractCount: number
}

export interface SearchHit {
  id: string
  title: string
  detail: string | null
}

export interface SearchResults {
  shows: SearchHit[]
  artists: SearchHit[]
  contracts: SearchHit[]
  emails: SearchHit[]
}
