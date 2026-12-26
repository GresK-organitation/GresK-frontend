import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"
import { checkExclusivity, rescheduleBooking } from "@/lib/api/booking"
import type { BookingResponse } from "@/lib/api/types/booking"
import { BookingActions } from "./booking-actions"

vi.mock("@/lib/api/booking")

const booking = {
  id: "b1", artistId: "a1", venueId: null, venueName: "Sala Ejemplo", venueCountry: "España", venueRegion: null, venueCity: "Barcelona", venueRadiusKm: null,
  eventDate: "2027-05-01T20:00:00Z", status: "HOLD_1", exclusivityDaysBefore: 30, exclusivityDaysAfter: 15,
} as BookingResponse

beforeEach(() => vi.resetAllMocks())

test("una fecha nueva que choca con otra avisa, pero deja guardarla", async () => {
  vi.mocked(checkExclusivity).mockResolvedValue([{ conflictingBookingId: "b2", venueName: "Sala Otra", eventDate: "2027-05-20T20:00:00Z" }])
  vi.mocked(rescheduleBooking).mockResolvedValue(booking)
  const onChange = vi.fn()
  render(<BookingActions booking={booking} onChange={onChange} onError={vi.fn()} />)
  fireEvent.click(screen.getByRole("button", { name: "Reprogramar" }))
  expect(checkExclusivity).not.toHaveBeenCalled()

  fireEvent.change(screen.getByLabelText("Fecha nueva"), { target: { value: "2027-05-18" } })
  expect(await screen.findByRole("status")).toHaveTextContent("Sala Otra")
  expect(checkExclusivity).toHaveBeenCalledWith(expect.objectContaining({ excludeBookingId: "b1", daysBefore: 30, daysAfter: 15 }))

  fireEvent.click(screen.getByRole("button", { name: "Guardar" }))
  await vi.waitFor(() => expect(onChange).toHaveBeenCalledWith(booking))
})
