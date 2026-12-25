const OWNER_KEY = 'dineease.ownerKey'
const DEMO_PASS_KEY = 'dineease.demoAdminPass'

export function readOwnerKey(): string {
  try {
    return sessionStorage.getItem(OWNER_KEY) || ''
  } catch {
    return ''
  }
}

export function saveOwnerKey(key: string): void {
  sessionStorage.setItem(OWNER_KEY, key)
}

export function clearOwnerKey(): void {
  sessionStorage.removeItem(OWNER_KEY)
}

export function isOwnerUnlocked(): boolean {
  return readOwnerKey() !== ''
}

export function readDemoPassphrase(): string {
  try {
    return localStorage.getItem(DEMO_PASS_KEY) || ''
  } catch {
    return ''
  }
}

export function hasDemoPassphrase(): boolean {
  return readDemoPassphrase() !== ''
}

export function saveDemoPassphrase(passphrase: string): void {
  localStorage.setItem(DEMO_PASS_KEY, passphrase)
}

export function demoPassphraseMatches(passphrase: string): boolean {
  const saved = readDemoPassphrase()
  return saved !== '' && passphrase === saved
}
