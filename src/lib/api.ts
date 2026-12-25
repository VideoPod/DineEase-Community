export function appBase(): string {
  const base = import.meta.env.BASE_URL || '/'
  return base.endsWith('/') ? base : `${base}/`
}

export function apiUrl(path: string): string {
  return `${appBase()}${path.replace(/^\//, '')}`
}

export function appPath(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  if (appBase() === '/') return clean
  return `${appBase().replace(/\/$/, '')}${clean}`
}
