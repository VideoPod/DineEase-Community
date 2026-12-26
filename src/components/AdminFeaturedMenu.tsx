import { useMemo, useState } from 'react'
import { dishPhotoAlt, normalizeDietaryTags, sanitizeFeaturedImageUrl } from '../lib/featuredMenu'
import { uid } from '../lib/ids'
import { useStore } from '../lib/store'
import type { FeaturedMenuItem, Venue } from '../types'

const emptyDraft = {
  name: '',
  price: '',
  category: '',
  description: '',
  imageUrl: '/menu/butter-burger.jpg',
  tags: '',
}

export function AdminFeaturedMenu({ venues }: { venues: Venue[] }) {
  const { updateFeaturedMenu } = useStore()
  const [venueId, setVenueId] = useState(venues[0]?.id || '')
  const venue = useMemo(() => venues.find((item) => item.id === venueId) || venues[0], [venueId, venues])
  const [draft, setDraft] = useState(emptyDraft)
  const [editingId, setEditingId] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  if (!venue) return null

  const items = venue.featuredMenu ?? []

  const saveItems = async (next: FeaturedMenuItem[]) => {
    setSaving(true)
    setError('')
    try {
      await updateFeaturedMenu(venue.id, next)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save featured menu')
    } finally {
      setSaving(false)
    }
  }

  const submitDraft = async () => {
    const name = draft.name.trim()
    const price = Number(draft.price)
    const imageUrl = sanitizeFeaturedImageUrl(draft.imageUrl)
    if (!name || !Number.isFinite(price) || price < 0) {
      setError('Dish name and a valid price are required.')
      return
    }
    if (draft.imageUrl.trim() && !imageUrl) {
      setError('Use a local /menu/... photo path or an https:// image URL.')
      return
    }
    const nextItem: FeaturedMenuItem = {
      id: editingId || uid('fm'),
      name,
      price: Math.round(price * 100) / 100,
      category: draft.category.trim(),
      description: draft.description.trim(),
      imageUrl,
      tags: normalizeDietaryTags(draft.tags),
    }
    const next = editingId ? items.map((item) => (item.id === editingId ? nextItem : item)) : [...items, nextItem]
    await saveItems(next)
    setDraft(emptyDraft)
    setEditingId('')
  }

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm">
      <h2 className="text-lg font-bold text-[#0F172A]">Featured Menu</h2>
      <p className="mt-1 text-sm text-[#1E293B]">
        Add, edit, or remove photo dishes for any venue. Photo paths can be local `/menu/...` files or `https://` URLs.
      </p>
      <label className="mt-3 block text-sm font-semibold text-[#0F172A]">
        Venue
        <select
          value={venue.id}
          onChange={(e) => {
            setVenueId(e.target.value)
            setEditingId('')
            setDraft(emptyDraft)
            setError('')
          }}
          className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal text-[#0F172A]"
        >
          {venues.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>

      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={item.id} className="flex items-start gap-3 rounded-2xl border border-slate-200 p-3">
            {item.imageUrl ? (
              <img src={item.imageUrl} alt={dishPhotoAlt(item)} className="h-14 w-14 rounded-xl object-cover" />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#E8EEF9] text-xs font-semibold text-[#0F172A]">
                No photo
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-[#0F172A]">
                {item.name} · ${item.price.toFixed(2)}
              </p>
              <p className="text-sm text-[#1E293B]">
                {item.category || 'Uncategorized'}
                {item.description ? ` · ${item.description}` : ''}
                {item.tags?.length ? ` · ${item.tags.join(', ')}` : ''}
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2">
              <button
                type="button"
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-[#0F172A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003EF7]"
                onClick={() => {
                  setEditingId(item.id)
                  setDraft({
                    name: item.name,
                    price: String(item.price),
                    category: item.category,
                    description: item.description,
                    imageUrl: item.imageUrl,
                    tags: (item.tags ?? []).join(', '),
                  })
                }}
              >
                Edit
              </button>
              <button
                type="button"
                className="rounded-full border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003EF7]"
                onClick={() => void saveItems(items.filter((entry) => entry.id !== item.id))}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <label className="block text-sm font-semibold text-[#0F172A]">
          Dish name
          <input
            value={draft.name}
            onChange={(e) => setDraft((current) => ({ ...current, name: e.target.value }))}
            className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal"
          />
        </label>
        <label className="block text-sm font-semibold text-[#0F172A]">
          Price
          <input
            value={draft.price}
            onChange={(e) => setDraft((current) => ({ ...current, price: e.target.value }))}
            inputMode="decimal"
            className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal"
          />
        </label>
        <label className="block text-sm font-semibold text-[#0F172A]">
          Category
          <input
            value={draft.category}
            onChange={(e) => setDraft((current) => ({ ...current, category: e.target.value }))}
            className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal"
          />
        </label>
        <label className="block text-sm font-semibold text-[#0F172A]">
          Photo URL
          <input
            value={draft.imageUrl}
            onChange={(e) => setDraft((current) => ({ ...current, imageUrl: e.target.value }))}
            placeholder="/menu/butter-burger.jpg"
            className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal"
          />
        </label>
        <label className="block text-sm font-semibold text-[#0F172A] md:col-span-2">
          Dietary tags
          <input
            value={draft.tags}
            onChange={(e) => setDraft((current) => ({ ...current, tags: e.target.value }))}
            placeholder="GF, Vegetarian, Spicy, Local Favorite"
            className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal"
          />
        </label>
        <label className="block text-sm font-semibold text-[#0F172A] md:col-span-2">
          Short description
          <textarea
            value={draft.description}
            onChange={(e) => setDraft((current) => ({ ...current, description: e.target.value }))}
            rows={2}
            className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 text-sm font-normal"
          />
        </label>
      </div>
      {error ? <p className="mt-2 text-sm font-semibold text-rose-700">{error}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => void submitDraft()}
          className="rounded-full bg-[#003EF7] px-4 py-2 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] disabled:bg-slate-300"
        >
          {editingId ? 'Save dish' : 'Add dish'}
        </button>
        {editingId ? (
          <button
            type="button"
            onClick={() => {
              setEditingId('')
              setDraft(emptyDraft)
            }}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-[#0F172A]"
          >
            Cancel edit
          </button>
        ) : null}
      </div>
    </section>
  )
}
