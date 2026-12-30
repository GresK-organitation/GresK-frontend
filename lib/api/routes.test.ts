import { beforeEach, describe, expect, test, vi } from "vitest"
import backendRoutes from "@/test/backend-routes.json"
import { ApiError } from "./client"
import { startSession } from "./session"

/**
 * El contrato con el backend, función a función: qué método, qué ruta y qué cuerpo sale de cada una.
 * `test/backend-routes.json` es la lista de rutas del OpenAPI del backend (`npm run routes:update`), así que una
 * ruta mal escrita o que el backend haya quitado hace fallar el test. Una función nueva sin su fila, también.
 */

/** Lo que se envía tal cual: el tipo de cada payload ya lo comprueba TypeScript. */
const P = { dato: 1 }
const FORM = Symbol("FormData")
const file = new File(["x"], "x.pdf")
const page = "page=0&size=100"
const pageOf = (size: number) => `page=0&size=${size}`

type Row = [args: unknown[], route: string, body?: unknown]

const ROUTES: Record<string, Record<string, Row>> = {
  account: {
    approvePromoter: [["A"], "PATCH /api/v1/admin/account/A/approve"],
    listPromoters: [[{ status: "PENDING", city: "Vic", page: 2 }], "GET /api/v1/admin/promoters?page=2&status=PENDING&city=Vic"],
    listUsers: [[], "GET /api/v1/admin/users?page=0"],
    suspendUser: [["A"], "PATCH /api/v1/admin/account/A/suspend"],
    activateUser: [["A"], "PATCH /api/v1/admin/promoter/A/active"],
    registerUser: [[{ email: "a@b.es" }], "POST /api/v1/auth/register/user", FORM],
    registerPromoter: [[{ email: "a@b.es" }, file], "POST /api/v1/auth/register/promoter", FORM],
  },
  agenda: {
    createAgendaEntry: [[P], "POST /api/v1/agenda/entries", P],
    getAgendaEntry: [["A"], "GET /api/v1/agenda/entries/A"],
    updateAgendaEntry: [["A", P, "THIS", "2027-01-01"], "PUT /api/v1/agenda/entries/A?scope=THIS&occurrenceDate=2027-01-01", P],
    deleteAgendaEntry: [["A", undefined, "2027-01-01"], "DELETE /api/v1/agenda/entries/A?scope=ALL&occurrenceDate=2027-01-01"],
    completeAgendaEntry: [["A"], "PATCH /api/v1/agenda/entries/A/complete"],
    getAgendaView: [["2027-01-01", "2027-01-31", ["TASK", "SHOW"]], "GET /api/v1/agenda/view?from=2027-01-01&to=2027-01-31&types=TASK%2CSHOW"],
    getCalendarAuthUrl: [["google"], "GET /api/v1/agenda/calendar-sync/google/authorize"],
    getCalendarAccounts: [[], "GET /api/v1/agenda/calendar-sync"],
    syncCalendarNow: [["A"], "POST /api/v1/agenda/calendar-sync/A/sync-now"],
    disconnectCalendarAccount: [["A"], "DELETE /api/v1/agenda/calendar-sync/A"],
  },
  artist: {
    getArtist: [["A"], "GET /api/v1/artists/A"],
    updateArtist: [["A", { name: "Ana", status: "available" }], "PUT /api/v1/artists/A", FORM],
    createArtist: [[{ name: "Ana", status: "available" }], "POST /api/v1/artists", FORM],
    getMyArtists: [[], `GET /api/v1/artists/me?${page}`],
    updateArtistStatus: [["A", "confirmed"], "PATCH /api/v1/artists/A/status", { status: "CONFIRMED" }],
    deleteArtist: [["A"], "DELETE /api/v1/artists/A"],
    getRecentArtists: [[], "GET /api/v1/promoters/me/artists/recent"],
    searchSpotifyArtists: [["Ana & Co"], "GET /api/v1/artists/spotify/search?name=Ana%20%26%20Co"],
    addBandMember: [["A", P], "POST /api/v1/artists/A/band-members", P],
    getBandMembers: [["A"], "GET /api/v1/artists/A/band-members"],
    updateBandMemberDocument: [["A", "B", P], "PUT /api/v1/artists/A/band-members/B/documents", P],
    getDocumentExpiryAlerts: [[], `GET /api/v1/promoter/document-expiry-alerts?${page}`],
    markDocumentExpiryAlertRead: [["A"], "PATCH /api/v1/promoter/document-expiry-alerts/A/read"],
    addRosterMember: [["A", P], "POST /api/v1/artists/A/roster", P],
    getRosterMembers: [["A"], "GET /api/v1/artists/A/roster"],
    updateRosterMember: [["A", "B", P], "PUT /api/v1/artists/A/roster/B", P],
    deactivateRosterMember: [["A", "B"], "POST /api/v1/artists/A/roster/B/deactivate"],
    uploadEpkAsset: [["A", P, file], "POST /api/v1/artists/A/epk", FORM],
    addEpkAssetVersion: [["A", "B", file], "POST /api/v1/artists/A/epk/B/versions", FORM],
    getEpkAssets: [["A"], "GET /api/v1/artists/A/epk"],
    archiveEpkAsset: [["A", "B"], "POST /api/v1/artists/A/epk/B/archive"],
    generateEpkShareLink: [["A", "B", P], "POST /api/v1/artists/A/epk/B/share-link", P],
    revokeEpkShareLink: [["A", "B"], "POST /api/v1/artists/A/epk/share-link/B/revoke"],
    getExploreProfile: [["A"], "GET /api/v1/artists/A/explore-profile"],
    saveExploreProfile: [["A", P], "PUT /api/v1/artists/A/explore-profile", P],
    getArtistSpotifyMetrics: [["A"], "GET /api/v1/artists/A/spotify-metrics"],
    getArtistTourHistory: [["A"], "GET /api/v1/artists/A/tour-history"],
    getArtistTraction: [["A"], "GET /api/v1/artists/A/traction"],
  },
  booking: {
    createHold: [[P], "POST /api/v1/bookings/holds", P],
    getBooking: [["A"], "GET /api/v1/bookings/A"],
    getBookings: [[{ from: "F", to: "T", status: "HOLD_1" }], `GET /api/v1/bookings?from=F&to=T&status=HOLD_1&${page}`],
    promoteBooking: [["A", { targetStatus: "CONFIRMED" }], "PATCH /api/v1/bookings/A/promote", { targetStatus: "CONFIRMED" }],
    cancelBooking: [["A"], "POST /api/v1/bookings/A/cancel"],
    rescheduleBooking: [["A", "D"], "PATCH /api/v1/bookings/A/reschedule", { newEventDate: "D" }],
    checkExclusivity: [[P], "POST /api/v1/bookings/exclusivity/check", P],
    completeMilestone: [["A", "B"], "PATCH /api/v1/bookings/A/milestones/B/complete"],
    skipMilestone: [["A", "B"], "PATCH /api/v1/bookings/A/milestones/B/skip"],
    getVenueGantt: [[{ from: "F", to: "T", venueId: "V" }], "GET /api/v1/bookings/venues/gantt?from=F&to=T&venueId=V"],
    getDaySheet: [["A"], "GET /api/v1/bookings/A/day-sheet"],
    updateDaySheet: [["A", P], "PUT /api/v1/bookings/A/day-sheet", P],
  },
  contract: {
    getContracts: [["SIGNED", "PERFORMANCE"], `GET /api/v1/contracts?${page}&status=SIGNED&type=PERFORMANCE`],
    getContract: [["A"], "GET /api/v1/contracts/A"],
    createContract: [[P], "POST /api/v1/contracts", P],
    updateContract: [["A", P], "PUT /api/v1/contracts/A", P],
    sendContract: [["A"], "POST /api/v1/contracts/A/send"],
    signContract: [["A"], "POST /api/v1/contracts/A/sign"],
    archiveContract: [["A"], "POST /api/v1/contracts/A/archive"],
    cancelContract: [["A"], "POST /api/v1/contracts/A/cancel"],
    cloneContract: [["A"], "POST /api/v1/contracts/A/clone"],
    uploadSignedPdf: [["A", file], "POST /api/v1/contracts/A/signed-pdf", FORM],
    getPublicContract: [["T"], "GET /api/v1/contracts/public/T"],
    getContractAuditTrail: [["A"], `GET /api/v1/contracts/A/audit-trail?${page}`],
    unlinkContractEvent: [["A"], "DELETE /api/v1/contracts/A/linked-event"],
    linkContract: [["A", { general: true }], "PUT /api/v1/contracts/A/link", { general: true }],
    getCompanyProfile: [[], "GET /api/v1/contracts/company-profile"],
    saveCompanyProfile: [[P], "PUT /api/v1/contracts/company-profile", P],
    getCounterparties: [[], `GET /api/v1/contracts/counterparties?${page}`],
    reopenContract: [["A"], "POST /api/v1/contracts/A/reopen"],
    getBranding: [[], "GET /api/v1/contracts/branding"],
    saveBranding: [[P], "PUT /api/v1/contracts/branding", P],
    uploadBrandingLogo: [[file], "POST /api/v1/contracts/branding/logo", FORM],
    getLogo: [["A"], "GET /api/v1/contracts/logos/A"],
    createContractVersion: [["A", "Cambio de caché"], "POST /api/v1/contracts/A/versions", { changeSummary: "Cambio de caché" }],
    getContractVersions: [["A"], `GET /api/v1/contracts/A/versions?${page}`],
    getBlueprints: [[], `GET /api/v1/contract-blueprints?${page}`],
    getBlueprint: [["A"], "GET /api/v1/contract-blueprints/A"],
    createBlueprint: [[P], "POST /api/v1/contract-blueprints", P],
    updateBlueprint: [["A", P], "PUT /api/v1/contract-blueprints/A", P],
    deleteBlueprint: [["A"], "DELETE /api/v1/contract-blueprints/A"],
    getClauseTemplates: [["PERFORMANCE"], `GET /api/v1/clause-templates?${page}&type=PERFORMANCE`],
    createClauseTemplate: [[P], "POST /api/v1/clause-templates", P],
    updateClauseTemplate: [["A", P], "PUT /api/v1/clause-templates/A", P],
    deleteClauseTemplate: [["A"], "DELETE /api/v1/clause-templates/A"],
  },
  curation: {
    createCuratedList: [[P], "POST /api/v1/lists", P],
    updateCuratedList: [["A", P], "PUT /api/v1/lists/A", P],
    deleteCuratedList: [["A"], "DELETE /api/v1/lists/A"],
    getCuratedList: [["A"], "GET /api/v1/lists/A"],
    getMyLists: [[], `GET /api/v1/lists/mine?${pageOf(20)}`],
    getDiscoverLists: [[], `GET /api/v1/lists/discover?${pageOf(20)}`],
    addListItem: [["A", P], "POST /api/v1/lists/A/items", P],
    removeListItem: [["A", "B"], "DELETE /api/v1/lists/A/items/B"],
    reorderListItems: [["A", P], "PUT /api/v1/lists/A/items/reorder", P],
    followList: [["A"], "POST /api/v1/lists/A/follow"],
    unfollowList: [["A"], "DELETE /api/v1/lists/A/follow"],
    getListFollowers: [["A"], `GET /api/v1/lists/A/followers?${pageOf(20)}`],
    getFollowingLists: [[], `GET /api/v1/users/me/following-lists?${pageOf(20)}`],
  },
  discovery: {
    getDiscoveryArtists: [
      [{
        name: "Ana", sizeTiers: ["MICRO", "SMALL"], genres: ["ROCK"], excludeGenres: ["POP"], city: "Vic", country: "ES", liveFilter: "UPCOMING",
        myCity: "Reus", onlyWithReviews: true, onlyWithDemandInMyCity: true, onlyNewOnPlatform: true, onlyWithMusicBrainz: true, sort: "FEED", page: 1, size: 5,
      }],
      "GET /api/v1/discovery/artists?name=Ana&sizeTiers=MICRO&sizeTiers=SMALL&genres=ROCK&excludeGenres=POP&city=Vic&country=ES&liveFilter=UPCOMING" +
        "&myCity=Reus&onlyWithReviews=true&onlyWithDemandInMyCity=true&onlyNewOnPlatform=true&onlyWithMusicBrainz=true&sort=FEED&page=1&size=5",
    ],
    getArtistDiscoveryDetail: [["A"], "GET /api/v1/discovery/artists/A"],
    voteBringThem: [["A"], "POST /api/v1/discovery/bring-them/artists/A/votes", { source: "ARTIST_PROFILE" }],
    removeBringThemVote: [["A"], "DELETE /api/v1/discovery/bring-them/artists/A/votes"],
    getBringThemHeatmap: [["A", { windowDays: 30, minVotesPerCell: 0, limit: 5 }], "GET /api/v1/discovery/bring-them/artists/A/heatmap?windowDays=30&minVotesPerCell=0&limit=5"],
    getBringThemSummary: [["A"], "GET /api/v1/discovery/bring-them/artists/A/summary"],
    getBringThemMe: [["A"], "GET /api/v1/discovery/bring-them/artists/A/me"],
    getNearbyArtists: [
      [{ lat: 41.4, lng: 2.1, radiusMeters: 3000, listenerTiers: ["MICRO"], genres: ["ROCK"], maxPriceEur: 0, dateRange: "TODAY" }],
      "GET /api/v1/discovery/proximity/nearby?lat=41.4&lng=2.1&radiusMeters=3000&listenerTiers=MICRO&genres=ROCK&maxPriceEur=0&dateRange=TODAY",
    ],
  },
  email: {
    getGmailAuthUrl: [[], "GET /api/v1/email/gmail/connect"],
    disconnectGmail: [[], "DELETE /api/v1/email/gmail/disconnect"],
    getGmailStatus: [[], "GET /api/v1/email/gmail/status"],
    getGmailLabels: [[], "GET /api/v1/email/gmail/labels"],
    chooseGmailLabel: [["Label_7"], "PUT /api/v1/email/gmail/label", { labelId: "Label_7" }],
    syncGmailNow: [[], "POST /api/v1/email/gmail/sync-now"],
    getPromoterEmails: [[], `GET /api/v1/promoters/me/emails?${page}`],
    getEmailDetail: [["A"], "GET /api/v1/promoters/me/emails/A"],
    linkEmailToEvent: [["A", "E"], "PATCH /api/v1/promoters/me/emails/A/link", { eventId: "E" }],
    linkEmail: [["A", { showId: "S" }], "PATCH /api/v1/promoters/me/emails/A/link", { showId: "S" }],
    unlinkEmail: [["A"], "DELETE /api/v1/promoters/me/emails/A/link"],
    getEmailAttachments: [["A"], "GET /api/v1/promoters/me/emails/A/attachments"],
    getShowDocuments: [["S"], `GET /api/v1/promoters/me/shows/S/documents?${page}`],
    reviewAttachment: [["A", { decision: "REJECT" }], "PATCH /api/v1/promoters/me/attachments/A/review", { decision: "REJECT" }],
    getEmailNegotiation: [["A"], "GET /api/v1/promoters/me/emails/A/negotiation"],
    refreshEmailNegotiation: [["A"], "POST /api/v1/promoters/me/emails/A/negotiation/refresh"],
    getShowNegotiations: [["S"], `GET /api/v1/promoters/me/shows/S/negotiations?${page}`],
    replyToEmail: [["A", { body: "Hola" }], "POST /api/v1/promoters/me/emails/A/reply", { body: "Hola" }],
    reprocessEmail: [["A"], "POST /api/v1/promoters/me/emails/A/reprocess"],
    getEmailThread: [["A"], `GET /api/v1/promoters/me/emails/A/thread?${page}`],
    getSuggestedShows: [["A"], "GET /api/v1/promoters/me/emails/A/suggested-shows"],
    getEventEmails: [["E"], `GET /api/v1/promoters/me/events/E/emails?${pageOf(20)}`],
    getEventEmailSummary: [["E"], "GET /api/v1/promoters/me/events/E/emails/summary"],
    getPendingDrafts: [[], `GET /api/v1/promoters/me/drafts?${page}`],
    getDraftDetail: [["A"], "GET /api/v1/promoters/me/drafts/A"],
    editDraft: [["A", "Hola"], "PUT /api/v1/promoters/me/drafts/A", { body: "Hola" }],
    approveDraft: [["A", "Hola"], "POST /api/v1/promoters/me/drafts/A/approve", { editedBody: "Hola" }],
    discardDraft: [["A"], "DELETE /api/v1/promoters/me/drafts/A"],
    getLatestRider: [["E"], "GET /api/v1/promoters/me/events/E/rider"],
    getRiderVersions: [["E"], `GET /api/v1/promoters/me/events/E/rider/versions?${page}`],
    confirmRiderVersion: [["E", "V"], "POST /api/v1/promoters/me/events/E/rider/versions/V/confirm"],
    getRiderVersionDiff: [["E", "V"], "GET /api/v1/promoters/me/events/E/rider/versions/V/diff"],
    updateRider: [["E", P], "PUT /api/v1/promoters/me/events/E/rider", P],
  },
  event: {
    createEvent: [[P, file], "POST /api/v1/events", FORM],
    changeTicketVat: [["A", 21], "PUT /api/v1/events/A/ticket-vat", { rate: 21 }],
    updateEvent: [["A", P, file], "PUT /api/v1/events/A", FORM],
    publishEvent: [["A"], "PUT /api/v1/events/A/publish"],
    getEvent: [["A"], "GET /api/v1/events/A"],
    getLastMinuteEvents: [[], `GET /api/v1/events/last-minute?${page}`],
    getEvents: [
      [{ genre: "ROCK", city: "Vic", dateFrom: "F", dateTo: "T", minPrice: 0, maxPrice: 20, artistName: "Ana", q: "sala" }],
      `GET /api/v1/events?genre=ROCK&city=Vic&dateFrom=F&dateTo=T&minPrice=0&maxPrice=20&artistName=Ana&q=sala&${pageOf(50)}`,
    ],
    setDiscount: [["A", P], "PUT /api/v1/events/A/discount", P],
    removeDiscount: [["A"], "DELETE /api/v1/events/A/discount"],
    updateEarlyAccess: [["A", P], "PUT /api/v1/events/A/early-access", P],
    getCalendarEvents: [["F", "T"], "GET /api/v1/events/calendar?from=F&to=T"],
    getCalendarHeatmap: [[2027, 1], "GET /api/v1/events/calendar/heatmap?year=2027&month=1"],
    purchaseTicket: [["E", "R"], "POST /api/v1/tickets", { eventId: "E", recommendationId: "R" }],
    getEventSalesTimeline: [["E"], "GET /api/v1/events/E/sales-timeline"],
  },
  expense: {
    getExpenses: [["S"], "GET /api/v1/shows/S/expenses"],
    getExpensesSummary: [[], "GET /api/v1/expenses/summary"],
    createExpense: [["S", P], "POST /api/v1/shows/S/expenses", P],
    updateExpense: [["S", "A", P], "PUT /api/v1/shows/S/expenses/A", P],
    deleteExpense: [["S", "A"], "DELETE /api/v1/shows/S/expenses/A"],
    approveExpense: [["S", "A"], "POST /api/v1/shows/S/expenses/A/approve"],
    reopenExpense: [["S", "A"], "POST /api/v1/shows/S/expenses/A/reopen"],
    payExpenses: [["S", ["A"], "D", "TRANSFER"], "POST /api/v1/shows/S/expenses/pay", { ids: ["A"], paidDate: "D", method: "TRANSFER" }],
    importSimulatorCosts: [["S"], "POST /api/v1/shows/S/expenses/import-simulator"],
    uploadExpenseDocument: [["S", "A", file], "POST /api/v1/shows/S/expenses/A/document", FORM],
    closeProduction: [["S", 120, 1500], "POST /api/v1/shows/S/close", { attendance: 120, revenue: 1500 }],
  },
  finance: {
    createEventPlan: [["E"], "POST /api/v1/finance/events/E/plan", {}],
    addCostLine: [["A", P], "POST /api/v1/finance/plans/A/cost-lines", P],
    updateCostLine: [["A", "B", P], "PUT /api/v1/finance/plans/A/cost-lines/B", P],
    deleteCostLine: [["A", "B"], "DELETE /api/v1/finance/plans/A/cost-lines/B"],
    getEventPlan: [["E"], "GET /api/v1/finance/events/E/plan"],
    getEventPnl: [["E"], "GET /api/v1/finance/events/E/pnl"],
    createSettlementAgreement: [[P], "POST /api/v1/finance/settlements/agreements", P],
    voidSettlementAgreement: [["A"], "DELETE /api/v1/finance/settlements/agreements/A"],
    calculateSettlement: [["A", 5], "POST /api/v1/finance/settlements/agreements/A/calculate", { ticketingCommission: 5 }],
    correctSettlement: [["A", P], "POST /api/v1/finance/settlements/A/correct", P],
    approveSettlement: [["A"], "POST /api/v1/finance/settlements/A/approve"],
    voidSettlement: [["A"], "POST /api/v1/finance/settlements/A/void"],
    getSettlement: [["A"], "GET /api/v1/finance/settlements/A"],
    getSettlements: [[], `GET /api/v1/finance/settlements?${page}`],
    createDeposit: [[P], "POST /api/v1/finance/installments/deposits", P],
    payInstallment: [["A", P], "POST /api/v1/finance/installments/A/pay", P],
    cancelInstallment: [["A"], "POST /api/v1/finance/installments/A/cancel"],
    getContractInstallments: [["C"], `GET /api/v1/finance/installments/contracts/C?${page}`],
    calculateWithholding: [[P], "POST /api/v1/finance/installments/withholding/calculate", P],
    createInvoice: [[P], "POST /api/v1/finance/invoices", P],
    rectifyInvoice: [["A", "Error"], "POST /api/v1/finance/invoices/A/rectify", { reason: "Error" }],
    markInvoicePaid: [["A"], "POST /api/v1/finance/invoices/A/mark-paid"],
    getEventInvoices: [["E"], `GET /api/v1/finance/invoices/events/E?${page}`],
    createSupplierInvoice: [[P], "POST /api/v1/finance/supplier-invoices", P],
    validateSupplierInvoice: [["A"], "POST /api/v1/finance/supplier-invoices/A/validate"],
    disputeSupplierInvoice: [["A", "No cuadra"], "POST /api/v1/finance/supplier-invoices/A/dispute", { reason: "No cuadra" }],
    markSupplierInvoicePaid: [["A"], "POST /api/v1/finance/supplier-invoices/A/mark-paid"],
    getEventSupplierInvoices: [["E"], `GET /api/v1/finance/supplier-invoices/events/E?${page}`],
  },
  journal: {
    createJournalEntry: [[P], "POST /api/v1/journal/entries", P],
    bulkCreateJournalEntries: [[P], "POST /api/v1/journal/entries/bulk", P],
    updateJournalEntry: [["A", P], "PUT /api/v1/journal/entries/A", P],
    deleteJournalEntry: [["A"], "DELETE /api/v1/journal/entries/A"],
    getJournalEntry: [["A"], "GET /api/v1/journal/entries/A"],
    getMyJournalEntries: [
      [{ artistId: "X", genre: "ROCK", dateFrom: "F", dateTo: "T" }],
      `GET /api/v1/journal/entries/mine?${pageOf(20)}&artistId=X&genre=ROCK&dateFrom=F&dateTo=T`,
    ],
    uploadJournalMedia: [["A", "AUDIO", file, 12], "POST /api/v1/journal/entries/A/media?mediaType=AUDIO", FORM],
    deleteJournalMedia: [["A", "M"], "DELETE /api/v1/journal/entries/A/media/M"],
    getRatingTemplates: [["ROCK"], "GET /api/v1/journal/rating-templates?genre=ROCK"],
    getFollowingJournal: [[], "GET /api/v1/journal/following"],
    getEventJournal: [["E"], "GET /api/v1/journal/events/E"],
    reportJournalEntry: [["A"], "POST /api/v1/journal/entries/A/reports"],
    getJournalReports: [[], `GET /api/v1/admin/journal-reports?${pageOf(20)}`],
    resolveJournalReport: [["A", "dismiss"], "POST /api/v1/admin/journal-reports/A/dismiss"],
  },
  logistics: {
    getTours: [[], `GET /api/v1/logistics/tours?${page}`],
    getTour: [["A"], "GET /api/v1/logistics/tours/A"],
    createTour: [[P], "POST /api/v1/logistics/tours", P],
    updateTourDetails: [["A", P], "PUT /api/v1/logistics/tours/A", P],
    updateTourLegs: [["A", [P]], "PUT /api/v1/logistics/tours/A/legs", { legs: [P] }],
    updateTourReferenceData: [["A", P], "PUT /api/v1/logistics/tours/A/reference-data", P],
    changeTourStatus: [["A", "CANCELLED", "Sin fechas"], "PATCH /api/v1/logistics/tours/A/status", { targetStatus: "CANCELLED", reason: "Sin fechas" }],
    getTourBook: [["A"], "GET /api/v1/logistics/tours/A/tour-book"],
    getTravelParty: [["A"], "GET /api/v1/logistics/travel-parties/by-tour/A"],
    createTravelParty: [["A"], "POST /api/v1/logistics/travel-parties", { tourId: "A" }],
    updateTravelPartyMembers: [["A", [P]], "PUT /api/v1/logistics/travel-parties/A/members", { members: [P] }],
    getItinerary: [["A"], "GET /api/v1/logistics/itineraries/by-tour/A"],
    createItinerary: [["A"], "POST /api/v1/logistics/itineraries", { tourId: "A" }],
    updateItinerarySegments: [["A", [P]], "PUT /api/v1/logistics/itineraries/A/segments", { segments: [P] }],
    getRoomingLists: [["A"], `GET /api/v1/logistics/rooming-lists/by-tour/A?${page}`],
    createRoomingList: [["A", P], "POST /api/v1/logistics/rooming-lists", { tourId: "A", ...P }],
    updateRoomingList: [["A", P], "PUT /api/v1/logistics/rooming-lists/A", P],
    generateRoomAssignments: [["A"], "POST /api/v1/logistics/rooming-lists/A/generate-assignments"],
    updateRoomAssignments: [["A", [P]], "PUT /api/v1/logistics/rooming-lists/A/assignments", { assignments: [P] }],
    getCrew: [[], `GET /api/v1/logistics/crew-members?${page}`],
    createCrewMember: [[P], "POST /api/v1/logistics/crew-members", P],
    updateCrewMember: [["A", P], "PUT /api/v1/logistics/crew-members/A", P],
    deactivateCrewMember: [["A"], "POST /api/v1/logistics/crew-members/A/deactivate"],
  },
  musicdna: {
    getMyMusicDnaHistory: [[6], "GET /api/v1/users/me/music-dna/history?limit=6"],
    generateMusicDnaCard: [[], "POST /api/v1/users/me/music-dna/card"],
    getPublicMusicDnaCard: [["T"], "GET /api/v1/music-dna/cards/T"],
    recordMusicDnaCardShare: [["T", "WHATSAPP"], "POST /api/v1/music-dna/cards/T/shares", { channel: "WHATSAPP" }],
    getEventMusicDnaInsights: [["E"], "GET /api/v1/events/E/music-dna-insights"],
    getMyMusicDna: [[], "GET /api/v1/users/me/music-dna"],
    getUserMusicDna: [["U"], "GET /api/v1/users/U/music-dna"],
  },
  overview: {
    getShowOverview: [["S"], "GET /api/v1/shows/S/overview"],
    getUnassigned: [[], "GET /api/v1/unassigned"],
    globalSearch: [["ana & co"], "GET /api/v1/search?q=ana%20%26%20co"],
  },
  passport: {
    getMyPassport: [[], "GET /api/v1/users/me/passport"],
    getEarlyAccess: [["E"], "GET /api/v1/events/E/early-access"],
    redeemEarlyAccess: [["E"], "POST /api/v1/events/E/early-access/redeem"],
    revokeStamp: [["A", P], "POST /api/v1/passport/stamps/A/revoke", P],
  },
  promoter: {
    getPromoterDashboard: [[], "GET /api/v1/promoters/me/dashboard"],
    getPromoterEvents: [[], "GET /api/v1/promoters/me/events"],
    getBringThemMilestones: [[], "GET /api/v1/promoters/me/bring-them/milestones"],
    getPromoterBringThemLeads: [[{ citySlug: "vic", minVotes: 0, limit: 5 }], "GET /api/v1/promoters/me/bring-them/demand?citySlug=vic&minVotes=0&limit=5"],
  },
  quotation: {
    createEventQuote: [["E", "EUR"], "POST /api/v1/events/E/quote", { currency: "EUR" }],
    getEventQuote: [["E"], "GET /api/v1/events/E/quote"],
    getSupplierSuggestions: [["A"], "GET /api/v1/events/A/quote/suggestions"],
    assignQuoteLineSupplier: [["E", "L", P], "POST /api/v1/events/E/quote/lines/L/supplier", P],
    confirmEventQuote: [["E"], "POST /api/v1/events/E/quote/confirm"],
  },
  review: {
    submitReview: [[P], "POST /api/v1/reviews", P],
    updateReview: [["A", P], "PUT /api/v1/reviews/A", P],
    getUserReviews: [[], `GET /api/v1/reviews/users/me?${page}`],
    getEventReviews: [["E"], `GET /api/v1/reviews/events/E?${page}`],
    getEventStats: [["E"], "GET /api/v1/reviews/events/E/stats"],
    getFollowingReviews: [[], `GET /api/v1/reviews/following?${pageOf(20)}`],
    addReviewLike: [["A"], "POST /api/v1/reviews/A/likes"],
    removeReviewLike: [["A"], "DELETE /api/v1/reviews/A/likes"],
    getUserAttendedEvents: [[], `GET /api/v1/users/me/events?${page}`],
  },
  rider: {
    createRider: [["A", "Gira"], "POST /api/v1/riders", { artistId: "A", name: "Gira" }],
    getRider: [["R"], "GET /api/v1/riders/R"],
    updateRider: [["R", P], "PUT /api/v1/riders/R", P],
    publishRider: [["R"], "POST /api/v1/riders/R/publish"],
    cloneRider: [["R"], "POST /api/v1/riders/R/clone"],
    getPublicRider: [["R", "T"], "GET /api/v1/riders/R/public/T"],
    getMyRiders: [[], `GET /api/v1/riders?${page}`],
    getArtistRiders: [["A"], `GET /api/v1/artists/A/riders?${page}`],
    addRiderLineItem: [["R", P], "POST /api/v1/riders/R/line-items", P],
    removeRiderLineItem: [["R", "L"], "DELETE /api/v1/riders/R/line-items/L"],
    setLineItemFulfillment: [["R", "L", "VENUE_STOCK"], "POST /api/v1/riders/R/line-items/L/fulfillment", { fulfillmentSource: "VENUE_STOCK" }],
    proposeLineItemSubstitution: [["R", "L", P], "POST /api/v1/riders/R/line-items/L/substitution", P],
    decideLineItemSubstitution: [["R", "L", false], "POST /api/v1/riders/R/line-items/L/substitution/decision", { approve: false }],
    linkRiderToEvent: [["E", "R"], "POST /api/v1/events/E/rider", { riderId: "R" }],
    getEventChecklist: [["E"], "GET /api/v1/events/E/checklist"],
    confirmChecklistItem: [["E", "L"], "PATCH /api/v1/events/E/checklist/L/confirm", { confirmedNotes: null }],
    getRiderAlerts: [[], `GET /api/v1/promoter/rider-alerts?${page}`],
    markAlertRead: [["A"], "PATCH /api/v1/promoter/rider-alerts/A/read"],
    getPendingRiders: [[], "GET /api/v1/promoter/pending-riders"],
    createRiderFromTemplate: [["CLUB", "A", "Gira"], "POST /api/v1/riders/from-template", { template: "CLUB", artistId: "A", name: "Gira" }],
    setRiderArchived: [["R", false], "POST /api/v1/riders/R/restore"],
    updateRiderLineItem: [["R", "L", P], "PUT /api/v1/riders/R/line-items/L", P],
    updateEventChecklist: [["E", "R"], "PUT /api/v1/events/E/checklist", { riderId: "R" }],
  },
  setlist: {
    getSetlist: [["E"], "GET /api/v1/setlists/events/E"],
    proposeSong: [["E", P], "POST /api/v1/setlists/events/E/songs", P],
    upvoteSong: [["E", "S"], "POST /api/v1/setlists/events/E/songs/S/upvotes"],
    confirmSetlist: [["E"], "POST /api/v1/setlists/events/E/confirm"],
  },
  sharing: {
    getShare: [["contract", "A"], "GET /api/v1/contracts/A/share-link"],
    createShare: [["rider", "A", 30], "POST /api/v1/riders/A/share-link", { expiresInDays: 30 }],
    revokeShare: [["contract", "A"], "DELETE /api/v1/contracts/A/share-link"],
    sendByEmail: [["rider", "A", P], "POST /api/v1/riders/A/email", P],
  },
  show: {
    createShow: [[P], "POST /api/v1/shows", P],
    getShows: [[{ status: "EN_VENTA" }], `GET /api/v1/shows?${page}&status=EN_VENTA`],
    getShow: [["S"], "GET /api/v1/shows/S"],
    updateShow: [["S", P], "PUT /api/v1/shows/S", P],
    updateShowVenue: [["S", P], "PUT /api/v1/shows/S/venue", P],
    simulateShow: [["S", P], "POST /api/v1/shows/S/simulate", P],
    setShowListingDraft: [["S", P, file], "PUT /api/v1/shows/S/listing", FORM],
    holdShow: [["S"], "POST /api/v1/shows/S/hold", { holdDurationHours: 72 }],
    confirmShow: [["S"], "POST /api/v1/shows/S/confirm"],
    openSales: [["S"], "POST /api/v1/shows/S/open-sales"],
    startExecution: [["S"], "POST /api/v1/shows/S/start-execution"],
    finishShow: [["S"], "POST /api/v1/shows/S/finish"],
    settleShow: [["S", P], "POST /api/v1/shows/S/settle", P],
    cancelShow: [["S"], "POST /api/v1/shows/S/cancel", {}],
    duplicateShow: [["S", P], "POST /api/v1/shows/S/duplicate", P],
    getShowTimeline: [["S"], `GET /api/v1/shows/S/timeline?${page}`],
    addTimelineEntry: [["S", P], "POST /api/v1/shows/S/timeline", P],
  },
  social: {
    searchUsers: [["ana"], `GET /api/v1/users/search?q=ana&${pageOf(20)}`],
    followUser: [["U"], "POST /api/v1/users/U/follow"],
    unfollowUser: [["U"], "DELETE /api/v1/users/U/follow"],
    getFollowers: [["U"], `GET /api/v1/users/U/followers?${pageOf(20)}`],
    getFollowing: [["U"], `GET /api/v1/users/U/following?${pageOf(20)}`],
    getFollowStats: [["U"], "GET /api/v1/users/U/follow-stats"],
    getFollowRequests: [[], `GET /api/v1/users/me/follow-requests?${pageOf(20)}`],
    acceptFollowRequest: [["U"], "POST /api/v1/users/U/follow-requests/accept"],
    rejectFollowRequest: [["U"], "POST /api/v1/users/U/follow-requests/reject"],
    getPrivacy: [[], "GET /api/v1/users/me/privacy"],
    setPrivacy: [[true], "PUT /api/v1/users/me/privacy", { isPrivate: true }],
  },
  supplier: {
    createSupplier: [[P], "POST /api/v1/suppliers", P],
    getSupplier: [["A"], "GET /api/v1/suppliers/A"],
    searchSuppliers: [[{ category: "SOUND", city: "Vic", activeOnly: true }], `GET /api/v1/suppliers?category=SOUND&city=Vic&activeOnly=true&${page}`],
    addCatalogItem: [["A", P], "POST /api/v1/suppliers/A/catalog-items", P],
    deactivateSupplier: [["A"], "PATCH /api/v1/suppliers/A/deactivate"],
    getSupplierUsageSummary: [[], `GET /api/v1/suppliers/usage-summary?${page}`],
    getSupplierUsage: [["A"], `GET /api/v1/suppliers/A/usage?${page}`],
  },
  tastemaker: {
    inviteTastemaker: [[P], "POST /api/v1/tastemakers", P],
    revokeTastemaker: [["A"], "POST /api/v1/tastemakers/A/revoke"],
    getTastemaker: [["A"], "GET /api/v1/tastemakers/A"],
    getMyTastemakerProfile: [[], "GET /api/v1/users/me/tastemaker-profile"],
    listTastemakers: [[{ status: "ACTIVE" }], `GET /api/v1/tastemakers?status=ACTIVE&${pageOf(20)}`],
    followTastemaker: [["A"], "POST /api/v1/tastemakers/A/follow"],
    unfollowTastemaker: [["A"], "DELETE /api/v1/tastemakers/A/follow"],
    getTastemakerFollowers: [["A"], `GET /api/v1/tastemakers/A/followers?${pageOf(20)}`],
    getFollowedTastemakers: [[], `GET /api/v1/users/me/followed-tastemakers?${page}`],
    createRecommendation: [[P], "POST /api/v1/tastemakers/recommendations", P],
    publishRecommendation: [["A"], "POST /api/v1/tastemakers/recommendations/A/publish"],
    retractRecommendation: [["A"], "POST /api/v1/tastemakers/recommendations/A/retract"],
    getRecommendation: [["A"], "GET /api/v1/tastemakers/recommendations/A"],
    getTastemakerRecommendations: [["A"], `GET /api/v1/tastemakers/A/recommendations?${pageOf(20)}`],
    getTastemakerRecommendationsManage: [["A"], `GET /api/v1/tastemakers/A/recommendations/manage?${pageOf(20)}`],
    getTastemakerFeed: [[], `GET /api/v1/users/me/tastemaker-feed?${pageOf(20)}`],
  },
  ticket: {
    getUserTickets: [[], `GET /api/v1/users/me/tickets?${page}`],
    scanTicket: [["A"], "POST /api/v1/tickets/A/scan"],
    getEventAccessStats: [["E"], "GET /api/v1/events/E/access-stats"],
  },
  trends: {
    getChronicles: [[], `GET /api/v1/tendencias/chronicles?${pageOf(20)}`],
    getMostReviewedArtists: [[{ from: "F", to: "T" }], "GET /api/v1/tendencias/artists/most-reviewed?from=F&to=T&limit=10"],
    getTopRatedArtists: [[], "GET /api/v1/tendencias/artists/top-rated?minReviews=5&limit=10"],
    getMostVisitedVenues: [[{ from: "F", to: "T" }], "GET /api/v1/tendencias/venues/most-visited?from=F&to=T&limit=10"],
    getTrendingGenres: [
      [{ currentFrom: "A", currentTo: "B", previousFrom: "C", previousTo: "D" }],
      "GET /api/v1/tendencias/genres/trending?currentFrom=A&currentTo=B&previousFrom=C&previousTo=D&limit=10",
    ],
    getMostDiscussedEvents: [[{ from: "F", to: "T" }], "GET /api/v1/tendencias/events/most-discussed?from=F&to=T&limit=10"],
    getHighestSellThroughEvents: [[{ from: "F", to: "T" }], "GET /api/v1/tendencias/events/highest-sell-through?from=F&to=T&limit=10"],
    listFeedSources: [[], `GET /api/v1/tendencias/admin/feed-sources?${page}`],
    createFeedSource: [[P], "POST /api/v1/tendencias/admin/feed-sources", P],
    approveFeedSource: [["A"], "PUT /api/v1/tendencias/admin/feed-sources/A/approve"],
    rejectFeedSource: [["A"], "PUT /api/v1/tendencias/admin/feed-sources/A/reject"],
    hideChronicle: [["A"], "PUT /api/v1/tendencias/admin/chronicles/A/hide"],
  },
  user: {
    getUserDashboard: [[], "GET /api/v1/users/me/dashboard"],
    updateUserProfile: [[P], "PUT /api/v1/users/me", P],
  },
  venue: {
    createVenue: [[P], "POST /api/v1/venues", P],
    getVenues: [[{ q: "apolo" }], `GET /api/v1/venues?q=apolo&${page}`],
    verifyVenue: [["V"], "POST /api/v1/venues/V/verify"],
    getVenue: [["V"], "GET /api/v1/venues/V"],
    getVenueSummary: [["V"], "GET /api/v1/venues/V/summary"],
    searchVenues: [["sala b"], "GET /api/v1/venues/search?q=sala%20b"],
    getVenueProfile: [["V"], "GET /api/v1/venues/V/profile"],
    updateVenueProfile: [["V", P], "PUT /api/v1/venues/V/profile", P],
    addCapacityConfiguration: [["V", P], "POST /api/v1/venues/V/capacity-configurations", P],
    updateCurfew: [["V", P], "PUT /api/v1/venues/V/curfew", P],
    updateEvacuationPlan: [["V", P], "PUT /api/v1/venues/V/evacuation-plan", P],
    updateLicense: [["V", P], "PUT /api/v1/venues/V/license", P],
    updateLoadingDock: [["V", P], "PUT /api/v1/venues/V/loading-dock", P],
  },
}

/** No son una petición, o lo que importa de ellas es lo que hacen después: `mapping.test.ts` y `downloads.test.ts`. */
const ELSEWHERE = new Set([
  "account.loginUser",
  "artist.getEpkPublicDownloadUrl",
  "contract.downloadContractPdf", "contract.isShareable",
  "email.downloadAttachment",
  "event.formatGenres", "event.purchasedTicketHref",
  "expense.downloadExpenseDocument",
  "logistics.downloadTourBookPdf", "logistics.downloadRoomingListCsv",
  "finance.downloadInvoicePdf",
  "musicdna.toRadarPoints",
  "overview.notifyUnassignedChanged",
  "rider.downloadRiderPdf", "rider.isHospitalityCategory",
  "sharing.openSignedPdf", "sharing.publicUrl",
  "ticket.getTicketQrImage",
])
const NOT_BACKEND = ["client", "landing", "page", "session"]

type Api = Record<string, (...args: unknown[]) => Promise<unknown>>
const modules = import.meta.glob<Api>(["./*.ts", "!./*.test.ts"], { eager: true })
const apiOf = (name: string) => modules[`./${name}.ts`]

const rows = Object.entries(ROUTES).flatMap(([module, functions]) =>
  Object.entries(functions).map(([name, row]) => ({ id: `${module}.${name}`, call: () => apiOf(module)[name](...row[0]), route: row[1], body: row[2] })),
)

const patterns = backendRoutes.map((route) => new RegExp(`^${route.replace(/\{\w+\}/g, "[^/]+")}$`))

let sent: { route: string; body: unknown }[]
let reply: () => Response

beforeEach(() => {
  startSession("sin-caducidad")
  sent = []
  vi.stubGlobal("fetch", async (url: string, { method = "GET", body }: RequestInit) => {
    sent.push({ route: `${method} ${url.replace("http://api.test", "")}`, body: typeof body === "string" ? JSON.parse(body) : body })
    return reply()
  })
})

describe("cada función pide lo que toca", () => {
  test.each(rows)("$id", async ({ call, route, body }) => {
    // Vale como página vacía, como artista y, por ser una lista, para lo que se recorre.
    const empty = Object.assign([], { content: [], page: 0, size: 100, total: 0, genres: [], status: "" })
    reply = () => Object.assign(new Response(null, { headers: { "Content-Type": "application/json" } }), { json: async () => empty })

    await call()

    expect(sent[0].route).toBe(route)
    if (body === FORM) expect(sent[0].body).toBeInstanceOf(FormData)
    else expect(sent[0].body).toEqual(body)
    expect(patterns.some((p) => p.test(route.split("?")[0])), `el backend no tiene ${route}`).toBe(true)
  })
})

describe("cada función explica por qué ha fallado", () => {
  test.each(rows)("$id", async ({ call }) => {
    reply = () => new Response("<html>", { status: 409 })
    const error = await call().then(() => null, (e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, message: expect.stringMatching(/\S/) })
  })
})

test("no queda ninguna función sin comprobar", () => {
  const exported = Object.entries(modules).flatMap(([path, module]) => {
    const name = path.slice(2, -3)
    if (NOT_BACKEND.includes(name)) return []
    return Object.keys(module).filter((key) => typeof module[key] === "function").map((key) => `${name}.${key}`)
  })
  expect(exported.filter((id) => !ELSEWHERE.has(id) && !rows.some((r) => r.id === id))).toEqual([])
})
