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
  notes: string
  website: string
}

const LOCAL_SIGNUPS = 'dineease.signups.v1'

function readLocalSignups(): RestaurantSignup[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_SIGNUPS) || '[]') as unknown
    return Array.isArray(parsed) ? (parsed as RestaurantSignup[]) : []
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
  return data.signups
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
  return data.signups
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
