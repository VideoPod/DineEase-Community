import { apiUrl, appPath } from './api'
import { demoPassphraseMatches, readOwnerKey } from './owner'

export type SignupStatus = 'new' | 'needs_changes' | 'approved' | 'archived'

export type RestaurantSignup = {
  id: string
  restaurantName: string
  ownerName: string
  ownerPhone: string
  ownerEmail: string
  managerName: string
  managerPhone: string
  managerEmail: string
  managerSameAsOwner: boolean
  cityState: string
  tableCount: number | null
  websiteUrl: string
  allowSiteImport: boolean
  streetAddress: string
  restaurantPhone: string
  hours: string
  cuisine: string
  notes: string
  status: SignupStatus
  createdAt: string
  approvedAt?: string
  venueSlug?: string
  hostPin?: string
  reviewNote?: string
  reviewedAt?: string
}

export type SignupInput = {
  restaurantName: string
  ownerName: string
  ownerPhone: string
  ownerEmail: string
  managerName: string
  managerPhone: string
  managerEmail: string
  managerSameAsOwner: boolean
  cityState: string
  tableCount: string
  websiteUrl: string
  allowSiteImport: boolean
  streetAddress: string
  restaurantPhone: string
  hours: string
  cuisine: string
  notes: string
  website: string
}

export type ApproveSignupResult = {
  signups: RestaurantSignup[]
  venueSlug: string
  hostPin: string
  createdVenue: boolean
  mailed: boolean
}

export type RequestChangesResult = {
  signups: RestaurantSignup[]
  mailed: boolean
}

export function normalizeWebsiteUrl(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  const url = new URL(withScheme)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Invalid website URL')
  }
  return url.toString()
}

export function generateCleanHostPin(): string {
  const blocked = new Set([
    '0000', '1111', '2222', '3333', '4444', '5555',
    '6666', '7777', '8888', '9999', '1234', '4321',
  ])
  for (let i = 0; i < 20; i += 1) {
    const pin = String(Math.floor(1000 + Math.random() * 9000))
    if (!blocked.has(pin)) return pin
  }
  return '4829'
}

export function buildWelcomeMessage(
  signup: RestaurantSignup,
  venueSlug: string,
  hostPin: string,
  origin: string,
): string {
  const greeting = signup.ownerName.trim() ? `Hi ${signup.ownerName.trim()},` : 'Hello,'
  const cleanOrigin = origin.replace(/\/$/, '')
  const publicUrl = `${cleanOrigin}${appPath(`/venue/${venueSlug}`)}`
  const hostUrl = `${cleanOrigin}${appPath(`/host/${venueSlug}`)}`
  return [
    greeting,
    '',
    `Great news — your DineEase page for ${signup.restaurantName} is live!`,
    '',
    'Your Public Restaurant Page:',
    publicUrl,
    '',
    'Your Host Dashboard (reservations, live waitlist & tables):',
    hostUrl,
    '',
    `Your 4-Digit Host PIN: ${hostPin}`,
    '',
    'Keep that Host PIN handy at your host stand so your team can manage bookings, walk-ins, and wait times anytime. If you would like any tweaks to your hours, tables, or menu photos, just reply to this message or give me a call.',
    '',
    'Best,',
    'Jim Murphy',
    'Real Wisconsin Website Design',
    '(920) 785-1219 | murph@realwis.com',
  ].join('\n')
}

export function buildChangesMessage(
  signup: RestaurantSignup,
  note: string,
  origin: string,
): string {
  const greeting = signup.ownerName.trim() ? `Hi ${signup.ownerName.trim()},` : 'Hello,'
  const cleanOrigin = origin.replace(/\/$/, '')
  const signupUrl = `${cleanOrigin}${appPath('/signup')}`
  return [
    greeting,
    '',
    `Thanks for submitting ${signup.restaurantName} to DineEase! Before we flip your page live, could you send over a quick update?`,
    '',
    'Note from Jim:',
    note.trim(),
    '',
    'You can reply directly to murph@realwis.com, call/text (920) 785-1219, or resubmit the quick form here:',
    signupUrl,
    '',
    'Once we have that, I will get your listing right up and live.',
    '',
    'Best,',
    'Jim Murphy',
    'Real Wisconsin Website Design',
    '(920) 785-1219 | murph@realwis.com',
  ].join('\n')
}

const LOCAL_SIGNUPS = 'dineease.signups.v1'

function asText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function safeStoredWebsiteUrl(value: unknown): string {
  const text = asText(value)
  if (!text) return ''
  try {
    return normalizeWebsiteUrl(text)
  } catch {
    return ''
  }
}

function normalizeStatus(value: unknown): SignupStatus {
  if (value === 'approved' || value === 'archived' || value === 'needs_changes') {
    return value
  }
  return 'new'
}

function normalizeSignup(entry: Partial<RestaurantSignup> & { id?: string }): RestaurantSignup {
  return {
    id: asText(entry.id) || `sig_${Date.now().toString(36)}`,
    restaurantName: asText(entry.restaurantName),
    ownerName: asText(entry.ownerName),
    ownerPhone: asText(entry.ownerPhone),
    ownerEmail: asText(entry.ownerEmail),
    managerName: asText(entry.managerName),
    managerPhone: asText(entry.managerPhone),
    managerEmail: asText(entry.managerEmail),
    managerSameAsOwner: Boolean(entry.managerSameAsOwner),
    cityState: asText(entry.cityState),
    tableCount: typeof entry.tableCount === 'number' ? entry.tableCount : null,
    websiteUrl: safeStoredWebsiteUrl(entry.websiteUrl),
    allowSiteImport: Boolean(entry.allowSiteImport) && Boolean(safeStoredWebsiteUrl(entry.websiteUrl)),
    streetAddress: asText(entry.streetAddress),
    restaurantPhone: asText(entry.restaurantPhone),
    hours: asText(entry.hours),
    cuisine: asText(entry.cuisine),
    notes: asText(entry.notes),
    status: normalizeStatus(entry.status),
    createdAt: asText(entry.createdAt) || new Date().toISOString(),
    approvedAt: asText(entry.approvedAt) || undefined,
    venueSlug: asText(entry.venueSlug) || undefined,
    hostPin: asText(entry.hostPin) || undefined,
    reviewNote: asText(entry.reviewNote) || undefined,
    reviewedAt: asText(entry.reviewedAt) || undefined,
  }
}

function readLocalSignups(): RestaurantSignup[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_SIGNUPS) || '[]') as unknown
    return Array.isArray(parsed) ? parsed.map((entry) => normalizeSignup(entry as Partial<RestaurantSignup>)) : []
  } catch {
    return []
  }
}

function writeLocalSignups(signups: RestaurantSignup[]): void {
  localStorage.setItem(LOCAL_SIGNUPS, JSON.stringify(signups))
}

export async function submitSignup(input: SignupInput, php: boolean): Promise<void> {
  if (input.website.trim()) return
  const same = input.managerSameAsOwner
  const payload = {
    ...input,
    cityState: input.cityState.trim() || 'Green Bay, WI',
    managerName: same ? input.ownerName : input.managerName,
    managerPhone: same ? input.ownerPhone : input.managerPhone,
    managerEmail: same ? input.ownerEmail : input.managerEmail,
    tableCount: Number(input.tableCount) || 0,
    websiteUrl: normalizeWebsiteUrl(input.websiteUrl),
    allowSiteImport: Boolean(input.websiteUrl.trim()) && input.allowSiteImport,
    streetAddress: input.streetAddress.trim(),
    restaurantPhone: input.restaurantPhone.trim(),
    hours: input.hours.trim(),
    cuisine: input.cuisine.trim(),
  }
  if (php) {
    const res = await fetch(apiUrl('api/signup.php'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = (await res.json()) as { ok?: boolean; error?: string }
    if (!res.ok || !data.ok) throw new Error(data.error || 'Could not send signup')
    return
  }
  const entry: RestaurantSignup = {
    id: `sig_${Date.now().toString(36)}`,
    restaurantName: payload.restaurantName.trim(),
    ownerName: payload.ownerName.trim(),
    ownerPhone: payload.ownerPhone.trim(),
    ownerEmail: payload.ownerEmail.trim(),
    managerName: payload.managerName.trim(),
    managerPhone: payload.managerPhone.trim(),
    managerEmail: payload.managerEmail.trim(),
    managerSameAsOwner: same,
    cityState: payload.cityState,
    tableCount: payload.tableCount || null,
    websiteUrl: payload.websiteUrl,
    allowSiteImport: payload.allowSiteImport,
    streetAddress: payload.streetAddress,
    restaurantPhone: payload.restaurantPhone,
    hours: payload.hours,
    cuisine: payload.cuisine,
    notes: payload.notes.trim(),
    status: 'new',
    createdAt: new Date().toISOString(),
  }
  writeLocalSignups([entry, ...readLocalSignups()])
}

export async function loadSignups(php: boolean): Promise<RestaurantSignup[]> {
  if (!php) return readLocalSignups()
  const res = await fetch(apiUrl('api/signup.php'), {
    cache: 'no-store',
    headers: { 'X-Owner-Key': readOwnerKey() },
  })
  if (res.status === 403) throw new Error('Owner key required')
  const data = (await res.json()) as { ok?: boolean; signups?: RestaurantSignup[]; error?: string }
  if (!res.ok || !data.ok || !Array.isArray(data.signups)) {
    throw new Error(data.error || 'Could not load signups')
  }
  return data.signups.map((entry) => normalizeSignup(entry))
}

export async function updateSignupStatus(id: string, status: SignupStatus, php: boolean): Promise<RestaurantSignup[]> {
  if (!php) {
    const next = readLocalSignups().map((entry) => (entry.id === id ? { ...entry, status } : entry))
    writeLocalSignups(next)
    return next
  }
  const res = await fetch(apiUrl('api/signup.php'), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'X-Owner-Key': readOwnerKey() },
    body: JSON.stringify({ id, status }),
  })
  const data = (await res.json()) as { ok?: boolean; signups?: RestaurantSignup[]; error?: string }
  if (!res.ok || !data.ok || !Array.isArray(data.signups)) {
    throw new Error(data.error || 'Could not update signup')
  }
  return data.signups.map((entry) => normalizeSignup(entry))
}

export async function approveSignup(
  id: string,
  php: boolean,
  localVenue?: { venueSlug: string; hostPin: string; createdVenue: boolean },
): Promise<ApproveSignupResult> {
  if (!php) {
    if (!localVenue) throw new Error('Could not activate venue in demo mode')
    const now = new Date().toISOString()
    const next = readLocalSignups().map((entry) =>
      entry.id === id
        ? {
            ...entry,
            status: 'approved' as const,
            approvedAt: now,
            venueSlug: localVenue.venueSlug,
            hostPin: localVenue.hostPin,
          }
        : entry,
    )
    writeLocalSignups(next)
    return {
      signups: next,
      venueSlug: localVenue.venueSlug,
      hostPin: localVenue.hostPin,
      createdVenue: localVenue.createdVenue,
      mailed: false,
    }
  }
  const res = await fetch(apiUrl('api/signup.php'), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'X-Owner-Key': readOwnerKey() },
    body: JSON.stringify({ id, action: 'approve' }),
  })
  const data = (await res.json()) as {
    ok?: boolean
    signups?: RestaurantSignup[]
    venueSlug?: string
    hostPin?: string
    createdVenue?: boolean
    mailed?: boolean
    error?: string
  }
  if (!res.ok || !data.ok || !Array.isArray(data.signups) || !data.venueSlug || !data.hostPin) {
    throw new Error(data.error || 'Could not approve signup')
  }
  return {
    signups: data.signups.map((entry) => normalizeSignup(entry)),
    venueSlug: data.venueSlug,
    hostPin: data.hostPin,
    createdVenue: Boolean(data.createdVenue),
    mailed: Boolean(data.mailed),
  }
}

export async function requestSignupChanges(
  id: string,
  note: string,
  php: boolean,
): Promise<RequestChangesResult> {
  const cleanNote = note.trim()
  if (!cleanNote) throw new Error('Please enter a short note for the restaurant owner.')
  if (!php) {
    const now = new Date().toISOString()
    const next = readLocalSignups().map((entry) =>
      entry.id === id
        ? {
            ...entry,
            status: 'needs_changes' as const,
            reviewNote: cleanNote,
            reviewedAt: now,
          }
        : entry,
    )
    writeLocalSignups(next)
    return { signups: next, mailed: false }
  }
  const res = await fetch(apiUrl('api/signup.php'), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'X-Owner-Key': readOwnerKey() },
    body: JSON.stringify({ id, action: 'request_changes', note: cleanNote }),
  })
  const data = (await res.json()) as {
    ok?: boolean
    signups?: RestaurantSignup[]
    mailed?: boolean
    error?: string
  }
  if (!res.ok || !data.ok || !Array.isArray(data.signups)) {
    throw new Error(data.error || 'Could not send note')
  }
  return {
    signups: data.signups.map((entry) => normalizeSignup(entry)),
    mailed: Boolean(data.mailed),
  }
}

export async function verifyOwnerKey(code: string, php: boolean): Promise<{ ok: boolean; error?: string }> {
  if (!php) {
    return demoPassphraseMatches(code) ? { ok: true } : { ok: false, error: 'Invalid owner code' }
  }
  const res = await fetch(apiUrl('api/signup.php'), {
    cache: 'no-store',
    headers: { 'X-Owner-Key': code },
  })
  if (res.ok) return { ok: true }
  try {
    const data = (await res.json()) as { error?: string }
    return { ok: false, error: data.error || 'Invalid owner code' }
  } catch {
    return { ok: false, error: 'Invalid owner code' }
  }
}
