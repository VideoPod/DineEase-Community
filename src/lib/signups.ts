import { apiUrl } from './api'
import { demoPassphraseMatches, readOwnerKey } from './owner'

export type SignupStatus = 'new' | 'approved' | 'archived'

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
    status: entry.status === 'approved' || entry.status === 'archived' ? entry.status : 'new',
    createdAt: asText(entry.createdAt) || new Date().toISOString(),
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
