import type { Blackout, Reservation, Venue, WaitlistEntry } from '../types'
import { formatTime, minutesFromMidnight, parseISODate } from './dates'

const ACTIVE_RES: Reservation['status'][] = ['pending', 'confirmed', 'seated']

export function slotCapacity(venue: Venue): number {
  let cap = venue.maxCoversPerSlot
  if (venue.fridayFishFryMode) cap += 4
  if (venue.packersGameDayMode) cap = Math.max(8, cap - 4)
  return cap
}

export function bookedCovers(reservations: Reservation[], venueId: string, date: string, time: string): number {
  return reservations
    .filter(
      (r) =>
        r.venueId === venueId &&
        r.date === date &&
        r.time === time &&
        ACTIVE_RES.includes(r.status),
    )
    .reduce((sum, r) => sum + r.partySize, 0)
}

export function slotsForDate(venue: Venue, date: string): string[] {
  const day = parseISODate(date).getDay()
  const hours = venue.hours.find((h) => h.day === day)
  if (!hours || hours.closed) return []
  const start = minutesFromMidnight(hours.open)
  let end = minutesFromMidnight(hours.close)
  if (end <= start) end += 24 * 60
  const lastSeat = end - 60
  const slots: string[] = []
  for (let m = start; m <= lastSeat; m += 30) {
    const wrapped = m % (24 * 60)
    const hh = String(Math.floor(wrapped / 60)).padStart(2, '0')
    const mm = String(wrapped % 60).padStart(2, '0')
    slots.push(`${hh}:${mm}`)
  }
  return slots
}

export function remainingCovers(
  venue: Venue,
  reservations: Reservation[],
  date: string,
  time: string,
): number {
  return Math.max(0, slotCapacity(venue) - bookedCovers(reservations, venue.id, date, time))
}

export function activeWaitlist(waitlist: WaitlistEntry[], venueId: string): WaitlistEntry[] {
  return waitlist
    .filter((w) => w.venueId === venueId && (w.status === 'waiting' || w.status === 'notified'))
    .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime())
}

export function queuePosition(waitlist: WaitlistEntry[], entry: WaitlistEntry): number {
  const queue = activeWaitlist(waitlist, entry.venueId)
  const idx = queue.findIndex((w) => w.id && w.id === entry.id)
  if (idx >= 0) return idx + 1
  const joined = new Date(entry.joinedAt).getTime()
  const ahead = queue.filter((w) => new Date(w.joinedAt).getTime() <= joined).length
  return ahead
}

export function estimateWaitMinutes(venue: Venue, waitlist: WaitlistEntry[], partySize: number, ahead = 0): number {
  const parties = ahead || activeWaitlist(waitlist, venue.id).length
  let minutes = parties * 11 + Math.max(0, partySize - 2) * 3
  if (venue.packersGameDayMode) minutes = Math.round(minutes * 1.35)
  if (venue.fridayFishFryMode) minutes = Math.round(minutes * 1.2)
  return Math.max(parties === 0 ? 5 : 8, minutes)
}

export function venueWaitEstimate(venue: Venue, waitlist: WaitlistEntry[]): number {
  const queue = activeWaitlist(waitlist, venue.id)
  if (queue.length === 0) return 0
  return estimateWaitMinutes(venue, waitlist, 2, queue.length)
}

export function hoursLabel(venue: Venue, date = new Date()): string {
  const hours = venue.hours.find((h) => h.day === date.getDay())
  if (!hours || hours.closed) return 'Closed today'
  return `${formatTime(hours.open)} – ${formatTime(hours.close)}`
}

export function blackoutsForDate(venue: Venue, date: string): Blackout[] {
  return (venue.blackouts ?? []).filter((blackout) => blackout.date === date)
}

export function allDayBlackout(venue: Venue, date: string): Blackout | undefined {
  return blackoutsForDate(venue, date).find((blackout) => blackout.allDay)
}

export function slotBlackout(venue: Venue, date: string, slot: string): Blackout | undefined {
  const allDay = allDayBlackout(venue, date)
  if (allDay) return allDay
  const slotStart = minutesFromMidnight(slot)
  const slotEnd = slotStart + 30
  return blackoutsForDate(venue, date).find((blackout) => {
    if (blackout.allDay) return true
    const start = minutesFromMidnight(blackout.startTime || '00:00')
    let end = minutesFromMidnight(blackout.endTime || '23:59')
    if (end <= start) end += 24 * 60
    return slotStart < end && slotEnd > start
  })
}

export function isOpenNow(venue: Venue, date = new Date()): boolean {
  const hours = venue.hours.find((h) => h.day === date.getDay())
  if (!hours || hours.closed) return false
  const now = date.getHours() * 60 + date.getMinutes()
  const start = minutesFromMidnight(hours.open)
  let end = minutesFromMidnight(hours.close)
  if (end <= start) end += 24 * 60
  const current = now < start && end > 24 * 60 ? now + 24 * 60 : now
  return current >= start && current < end
}
