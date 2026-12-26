const EASY_READ_KEY = 'dineease.easyRead.v1'

export function readEasyRead(): boolean {
  try {
    return localStorage.getItem(EASY_READ_KEY) === '1'
  } catch {
    return false
  }
}

export function applyEasyRead(enabled: boolean): void {
  document.documentElement.classList.toggle('easy-read', enabled)
  document.documentElement.style.colorScheme = enabled ? 'light dark' : ''
  try {
    localStorage.setItem(EASY_READ_KEY, enabled ? '1' : '0')
  } catch {
    /* ignore quota / private mode */
  }
}
