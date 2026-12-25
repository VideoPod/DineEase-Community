const PREFIX = 'dineease.hostUnlock.'

export function hostUnlockKey(venueId: string): string {
  return `${PREFIX}${venueId}`
}

export function isHostUnlocked(venueId: string): boolean {
  try {
    return sessionStorage.getItem(hostUnlockKey(venueId)) === '1'
  } catch {
    return false
  }
}

export function unlockHost(venueId: string, pin?: string): void {
  sessionStorage.setItem(hostUnlockKey(venueId), '1')
  if (pin) sessionStorage.setItem(`dineease.hostPin.${venueId}`, pin)
}

export function lockHost(venueId: string): void {
  sessionStorage.removeItem(hostUnlockKey(venueId))
  sessionStorage.removeItem(`dineease.hostPin.${venueId}`)
}

export function readHostAuth(): { venueId: string; pin: string } | null {
  try {
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i)
      if (!key?.startsWith('dineease.hostPin.')) continue
      const pin = sessionStorage.getItem(key) || ''
      const venueId = key.slice('dineease.hostPin.'.length)
      if (venueId && /^\d{4}$/.test(pin) && sessionStorage.getItem(hostUnlockKey(venueId)) === '1') {
        return { venueId, pin }
      }
    }
  } catch {
    return null
  }
  return null
}

export function isFourDigitPin(value: string): boolean {
  return /^\d{4}$/.test(value)
}
