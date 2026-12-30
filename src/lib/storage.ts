import { createSeedState } from '../data/seed'
import type { AppState, FeaturedMenuItem, PersistenceMode, Reservation, Venue, WaitlistEntry } from '../types'
import { apiUrl } from './api'
import { readHostAuth } from './hostPin'
import { readOwnerKey } from './owner'
import { normalizeState, stateNeedsMigration } from './normalize'

const LOCAL_KEY = 'dineease.state.v1'
let PHP_URL = apiUrl('api/state.php')
const GUEST_BOOKINGS_KEY = 'dineease.guestBookingRecords'
const GUEST_WAITLIST_KEY = 'dineease.guestWaitlistRecords'

function isAppState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false
  const v = value as AppState
  return Array.isArray(v.venues) && Array.isArray(v.reservations) && Array.isArray(v.waitlist)
}

function phpHeaders(includeHost = true): HeadersInit {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (!includeHost) return headers
  const auth = readHostAuth()
  if (auth) {
    headers['X-Host-Pin'] = auth.pin
    headers['X-DineEase-Venue-Id'] = auth.venueId
    headers['X-DineEase-Host-Pin'] = auth.pin
  }
  const ownerKey = readOwnerKey()
  if (ownerKey) headers['X-Owner-Key'] = ownerKey
  return headers
}

function readRecordMap<T>(key: string): Record<string, T> {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '{}') as unknown
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, T>) : {}
  } catch {
    return {}
  }
}

function writeRecordMap<T>(key: string, records: Record<string, T>): void {
  localStorage.setItem(key, JSON.stringify(records))
}

export function rememberGuestBooking(reservation: Reservation): void {
  rememberGuestRef('booking', reservation.code)
  const records = readRecordMap<Reservation>(GUEST_BOOKINGS_KEY)
  records[reservation.code.toUpperCase()] = reservation
  writeRecordMap(GUEST_BOOKINGS_KEY, records)
}

export function rememberGuestWaitlist(entry: WaitlistEntry): void {
  rememberGuestRef('waitlist', entry.id)
  const records = readRecordMap<WaitlistEntry>(GUEST_WAITLIST_KEY)
  records[entry.id] = entry
  writeRecordMap(GUEST_WAITLIST_KEY, records)
}

export function readGuestBooking(code: string): Reservation | undefined {
  return readRecordMap<Reservation>(GUEST_BOOKINGS_KEY)[code.toUpperCase()]
}

export function readGuestWaitlistEntry(id: string): WaitlistEntry | undefined {
  return readRecordMap<WaitlistEntry>(GUEST_WAITLIST_KEY)[id]
}

async function probePhp(url: string): Promise<boolean> {
  try {
    const res = await fetch(`${url}?action=health`, { cache: 'no-store' })
    if (!res.ok) return false
    const data = (await res.json()) as { ok?: boolean }
    return data.ok === true
  } catch {
    return false
  }
}

export async function detectPhpBackend(): Promise<boolean> {
  if (await probePhp(apiUrl('api/state.php'))) {
    PHP_URL = apiUrl('api/state.php')
    return true
  }
  if (await probePhp(apiUrl('api/dineease.php'))) {
    PHP_URL = apiUrl('api/dineease.php')
    return true
  }
  return false
}

export function loadLocalState(): AppState {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (!raw) {
      const seed = createSeedState()
      localStorage.setItem(LOCAL_KEY, JSON.stringify(seed))
      return seed
    }
    const parsed = JSON.parse(raw) as unknown
    if (!isAppState(parsed) || parsed.venues.length === 0) {
      const seed = createSeedState()
      localStorage.setItem(LOCAL_KEY, JSON.stringify(seed))
      return seed
    }
    const normalized = normalizeState(parsed)
    if (stateNeedsMigration(parsed, normalized)) {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(normalized))
    }
    return normalized
  } catch {
    const seed = createSeedState()
    localStorage.setItem(LOCAL_KEY, JSON.stringify(seed))
    return seed
  }
}

export function saveLocalState(state: AppState): void {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(state))
}

async function fetchPhpSnapshot(): Promise<{ state?: AppState; empty?: boolean }> {
  const res = await fetch(`${PHP_URL}?action=snapshot`, { cache: 'no-store', headers: phpHeaders() })
  if (res.status === 401 && readHostAuth()) {
    const retry = await fetch(`${PHP_URL}?action=snapshot`, { cache: 'no-store' })
    if (!retry.ok) throw new Error('Could not load DineEase data')
    return (await retry.json()) as { state?: AppState; empty?: boolean }
  }
  if (!res.ok) throw new Error('Could not load DineEase data')
  return (await res.json()) as { state?: AppState; empty?: boolean }
}

export async function loadPhpState(): Promise<AppState> {
  const data = await fetchPhpSnapshot()
  if (data.empty || !isAppState(data.state) || data.state.venues.length === 0) {
    throw new Error('Could not load DineEase data')
  }
  const normalized = normalizeState(data.state)
  if (stateNeedsMigration(data.state, normalized) && readHostAuth()) {
    try {
      return await savePhpState(normalized, data.state.version ?? 0)
    } catch {
      return normalized
    }
  }
  return normalized
}

export async function savePhpState(state: AppState, expectedVersion: number, bootstrap = false): Promise<AppState> {
  const res = await fetch(`${PHP_URL}?action=snapshot`, {
    method: 'POST',
    headers: phpHeaders(!bootstrap),
    body: JSON.stringify({ expectedVersion, state }),
  })
  const data = (await res.json()) as { ok?: boolean; state?: AppState; error?: string }
  if (!res.ok || !data.ok || !isAppState(data.state)) {
    throw new Error(data.error || 'Could not save DineEase data')
  }
  return normalizeState(data.state)
}

export async function unlockPhpHost(venueId: string, pin: string): Promise<AppState> {
  const res = await fetch(`${PHP_URL}?action=unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ venueId, pin }),
  })
  const data = (await res.json()) as { ok?: boolean; state?: AppState; error?: string }
  if (!res.ok || !data.ok || !isAppState(data.state)) {
    throw new Error(data.error || 'PIN does not match')
  }
  return normalizeState(data.state)
}

export async function phpCreateReservation(
  input: Omit<Reservation, 'id' | 'code' | 'status' | 'createdAt'> & { status?: Reservation['status']; website?: string },
): Promise<{ reservation: Reservation; state: AppState }> {
  const res = await fetch(`${PHP_URL}?action=create_reservation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const data = (await res.json()) as { ok?: boolean; reservation?: Reservation; state?: AppState; error?: string }
  if (!res.ok || !data.ok || !data.reservation || !isAppState(data.state)) {
    throw new Error(data.error || 'Could not save reservation')
  }
  return { reservation: data.reservation, state: normalizeState(data.state) }
}

export async function phpCancelReservation(code: string): Promise<AppState> {
  const res = await fetch(`${PHP_URL}?action=cancel_reservation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  })
  const data = (await res.json()) as { ok?: boolean; state?: AppState; error?: string }
  if (!res.ok || !data.ok || !isAppState(data.state)) {
    throw new Error(data.error || 'Could not cancel reservation')
  }
  return normalizeState(data.state)
}

export async function phpJoinWaitlist(
  input: Omit<WaitlistEntry, 'id' | 'status' | 'joinedAt'> & { website?: string },
): Promise<{ entry: WaitlistEntry; state: AppState }> {
  const res = await fetch(`${PHP_URL}?action=join_waitlist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const data = (await res.json()) as { ok?: boolean; entry?: WaitlistEntry; state?: AppState; error?: string }
  if (!res.ok || !data.ok || !data.entry || !isAppState(data.state)) {
    throw new Error(data.error || 'Could not join waitlist')
  }
  return { entry: data.entry, state: normalizeState(data.state) }
}

export async function phpCancelWaitlist(id: string): Promise<AppState> {
  const res = await fetch(`${PHP_URL}?action=cancel_waitlist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  })
  const data = (await res.json()) as { ok?: boolean; state?: AppState; error?: string }
  if (!res.ok || !data.ok || !isAppState(data.state)) {
    throw new Error(data.error || 'Could not leave waitlist')
  }
  return normalizeState(data.state)
}

export async function phpLookupBooking(code: string): Promise<Reservation | undefined> {
  const res = await fetch(`${PHP_URL}?action=booking&code=${encodeURIComponent(code)}`, { cache: 'no-store' })
  if (res.status === 404) return undefined
  const data = (await res.json()) as { ok?: boolean; reservation?: Reservation }
  return data.ok && data.reservation ? data.reservation : undefined
}

export type OwnerVenueInput = {
  name: string
  address?: string
  tagline?: string
  city?: string
  phone?: string
  hostPin?: string
  tableCount?: number
  hoursNote?: string
}

export async function phpAddVenue(input: OwnerVenueInput): Promise<Venue> {
  const res = await fetch(`${PHP_URL}?action=add_venue`, {
    method: 'POST',
    headers: phpHeaders(),
    body: JSON.stringify(input),
  })
  const data = (await res.json()) as { ok?: boolean; venue?: Venue; error?: string }
  if (!res.ok || !data.ok || !data.venue) {
    throw new Error(data.error || 'Could not add venue')
  }
  return data.venue
}

export async function phpUpdateFeaturedMenu(venueId: string, featuredMenu: FeaturedMenuItem[]): Promise<AppState> {
  const res = await fetch(`${PHP_URL}?action=featured_menu`, {
    method: 'POST',
    headers: phpHeaders(),
    body: JSON.stringify({ venueId, featuredMenu }),
  })
  const data = (await res.json()) as { ok?: boolean; state?: AppState; error?: string }
  if (!res.ok || !data.ok || !data.state) {
    throw new Error(data.error || 'Could not save featured menu')
  }
  return normalizeState(data.state)
}

export async function phpSetVenuePin(venueId: string, hostPin: string): Promise<AppState> {
  const res = await fetch(`${PHP_URL}?action=set_pin`, {
    method: 'POST',
    headers: phpHeaders(),
    body: JSON.stringify({ venueId, hostPin }),
  })
  const data = (await res.json()) as { ok?: boolean; state?: AppState; error?: string }
  if (!res.ok || !data.ok || !data.state) {
    throw new Error(data.error || 'Could not update host PIN')
  }
  return normalizeState(data.state)
}

export async function phpDeleteVenue(venueId: string): Promise<void> {
  const res = await fetch(`${PHP_URL}?action=delete_venue`, {
    method: 'POST',
    headers: phpHeaders(),
    body: JSON.stringify({ venueId }),
  })
  const data = (await res.json()) as { ok?: boolean; error?: string }
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Could not delete venue')
  }
}

export async function phpLookupWaitlist(id: string): Promise<WaitlistEntry | undefined> {
  const res = await fetch(`${PHP_URL}?action=waitlist&id=${encodeURIComponent(id)}`, { cache: 'no-store' })
  if (res.status === 404) return undefined
  const data = (await res.json()) as { ok?: boolean; entry?: WaitlistEntry }
  return data.ok && data.entry ? data.entry : undefined
}

export async function loadState(mode: PersistenceMode): Promise<AppState> {
  return mode === 'php' ? loadPhpState() : loadLocalState()
}

export function rememberGuestRef(kind: 'booking' | 'waitlist', id: string): void {
  const key = kind === 'booking' ? 'dineease.myBookings' : 'dineease.myWaitlist'
  const current = readGuestRefs(kind)
  if (!current.includes(id)) {
    localStorage.setItem(key, JSON.stringify([id, ...current].slice(0, 20)))
  }
}

export function readGuestRefs(kind: 'booking' | 'waitlist'): string[] {
  const key = kind === 'booking' ? 'dineease.myBookings' : 'dineease.myWaitlist'
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]') as unknown
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}
