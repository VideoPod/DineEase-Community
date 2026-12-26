import type { FeaturedMenuItem } from '../types'

export function dishPhotoAlt(item: Pick<FeaturedMenuItem, 'name' | 'description'>): string {
  const detail = item.description.trim()
  return detail ? `Photo of ${item.name}: ${detail}` : `Photo of ${item.name}`
}

export function sanitizeFeaturedImageUrl(value: string): string {
  const text = value.trim()
  if (!text) return ''
  if (/^\/menu\/[A-Za-z0-9._-]+$/.test(text)) return text
  try {
    const url = new URL(text)
    if (url.protocol === 'https:') return url.toString()
  } catch {
    return ''
  }
  return ''
}

export function normalizeFeaturedItem(value: unknown, index: number): FeaturedMenuItem | null {
  if (!value || typeof value !== 'object') return null
  const item = value as Partial<FeaturedMenuItem>
  const name = typeof item.name === 'string' ? item.name.trim() : ''
  if (!name) return null
  const price = typeof item.price === 'number' && Number.isFinite(item.price) ? item.price : Number(item.price)
  return {
    id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `fm_${index}`,
    name,
    price: Number.isFinite(price) && price >= 0 ? Math.round(price * 100) / 100 : 0,
    category: typeof item.category === 'string' ? item.category.trim() : '',
    description: typeof item.description === 'string' ? item.description.trim() : '',
    imageUrl: sanitizeFeaturedImageUrl(typeof item.imageUrl === 'string' ? item.imageUrl : ''),
    tags: normalizeDietaryTags(item.tags),
  }
}

export function normalizeDietaryTags(value: unknown): string[] {
  const raw = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : []
  const tags: string[] = []
  for (const entry of raw) {
    if (typeof entry !== 'string') continue
    const tag = entry.trim().slice(0, 24)
    if (!tag || tags.includes(tag)) continue
    tags.push(tag)
    if (tags.length >= 6) break
  }
  return tags
}
