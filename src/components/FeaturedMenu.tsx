import { Camera, X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { dishPhotoAlt } from '../lib/featuredMenu'
import type { FeaturedMenuItem } from '../types'

type PreviewState = {
  item: FeaturedMenuItem
  top: number
  left: number
}

const CARD_WIDTH = 320
const CARD_HEIGHT = 460

function clampPreview(rect: DOMRect): { top: number; left: number } {
  const gap = 12
  let left = rect.right + gap
  if (left + CARD_WIDTH > window.innerWidth - gap) {
    left = rect.left - CARD_WIDTH - gap
  }
  if (left < gap) left = gap
  if (left + CARD_WIDTH > window.innerWidth - gap) {
    left = Math.max(gap, window.innerWidth - CARD_WIDTH - gap)
  }
  let top = rect.top
  if (top + CARD_HEIGHT > window.innerHeight - gap) {
    top = window.innerHeight - CARD_HEIGHT - gap
  }
  if (top < gap) top = gap
  return { top, left }
}

function DishPhoto({
  item,
  className,
}: {
  item: FeaturedMenuItem
  className: string
}) {
  const [failed, setFailed] = useState(false)
  if (!item.imageUrl || failed) {
    return (
      <span className={`flex items-center justify-center bg-[#E8EEF9] text-[#0F172A] ${className}`} aria-hidden="true">
        <Camera size={18} />
      </span>
    )
  }
  return (
    <img
      src={item.imageUrl}
      alt={dishPhotoAlt(item)}
      className={className}
      onError={() => setFailed(true)}
    />
  )
}

function DietaryBadges({ tags }: { tags?: string[] }) {
  if (!tags?.length) return null
  return (
    <span className="mt-1 flex flex-wrap gap-1" aria-label={`Dietary tags: ${tags.join(', ')}`}>
      {tags.map((tag) => (
        <span
          key={tag}
          className="rounded-full border border-[#0F172A] bg-[#F8F9FC] px-2 py-0.5 text-[11px] font-bold text-[#0F172A]"
        >
          {tag}
        </span>
      ))}
    </span>
  )
}

function DishCardBody({ item }: { item: FeaturedMenuItem }) {
  return (
    <>
      <DishPhoto item={item} className="aspect-[16/10] w-full object-cover" />
      <div className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-extrabold text-[#0F172A]">{item.name}</h3>
          <p className="shrink-0 text-base font-extrabold text-[#0F172A]">${item.price.toFixed(2)}</p>
        </div>
        {item.category ? (
          <p className="inline-flex rounded-full bg-[#003EF7] px-2.5 py-0.5 text-xs font-bold text-white">{item.category}</p>
        ) : null}
        <DietaryBadges tags={item.tags} />
        {item.description ? <p className="text-sm leading-5 text-[#1E293B]">{item.description}</p> : null}
      </div>
    </>
  )
}

export function FeaturedMenu({ items }: { items: FeaturedMenuItem[] }) {
  const titleId = useId()
  const dialogTitleId = useId()
  const [preview, setPreview] = useState<PreviewState | null>(null)
  const [pinned, setPinned] = useState<FeaturedMenuItem | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const previewCardRef = useRef<HTMLDivElement | null>(null)
  const skipFocusPreviewRef = useRef(false)

  const closePinned = () => {
    skipFocusPreviewRef.current = true
    setPinned(null)
    setPreview(null)
    window.setTimeout(() => triggerRef.current?.focus(), 0)
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (pinned) {
        event.preventDefault()
        closePinned()
        return
      }
      if (preview) {
        event.preventDefault()
        setPreview(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pinned, preview])

  useEffect(() => {
    if (!pinned) return
    closeRef.current?.focus()
  }, [pinned])

  useLayoutEffect(() => {
    if (!preview || pinned) return
    const card = previewCardRef.current
    if (!card) return
    const gap = 12
    const rect = card.getBoundingClientRect()
    let top = preview.top
    let left = preview.left
    if (left + rect.width > window.innerWidth - gap) left = Math.max(gap, window.innerWidth - rect.width - gap)
    if (left < gap) left = gap
    if (top + rect.height > window.innerHeight - gap) top = Math.max(gap, window.innerHeight - rect.height - gap)
    if (top < gap) top = gap
    if (Math.abs(top - preview.top) > 0.5 || Math.abs(left - preview.left) > 0.5) {
      setPreview({ ...preview, top, left })
    }
  }, [preview, pinned])

  if (items.length === 0) return null

  const showPreview = (item: FeaturedMenuItem, target: HTMLElement) => {
    if (pinned) return
    setPreview({ item, ...clampPreview(target.getBoundingClientRect()) })
  }

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm" aria-labelledby={titleId}>
      <h2 id={titleId} className="text-lg font-bold text-[#0F172A]">
        Featured Menu
      </h2>
      <p className="mt-1 text-sm text-[#1E293B]">
        Hover, focus, or tap a dish to see a larger photo. Press Escape to close.
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Food allergies? Please ask your server — tags are a guide only.
      </p>
      <ul className="mt-4 divide-y divide-slate-200">
        {items.map((item) => {
          const previewId = `dish-preview-${item.id}`
          const expanded = pinned?.id === item.id
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={expanded}
                aria-describedby={preview?.item.id === item.id ? previewId : undefined}
                className="flex w-full items-center gap-3 rounded-2xl px-1 py-3 text-left transition hover:bg-[#F8F9FC] focus-visible:bg-[#F8F9FC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003EF7]"
                onMouseEnter={(event) => showPreview(item, event.currentTarget)}
                onMouseLeave={() => {
                  if (!pinned) setPreview(null)
                }}
                onFocus={(event) => {
                  triggerRef.current = event.currentTarget
                  if (skipFocusPreviewRef.current) {
                    skipFocusPreviewRef.current = false
                    return
                  }
                  showPreview(item, event.currentTarget)
                }}
                onBlur={() => {
                  if (!pinned) setPreview(null)
                }}
                onClick={(event) => {
                  triggerRef.current = event.currentTarget
                  setPreview(null)
                  setPinned(item)
                }}
              >
                <DishPhoto item={item} className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-[#0F172A]">{item.name}</span>
                  <span className="mt-0.5 block truncate text-sm text-[#1E293B]">{item.description}</span>
                  <DietaryBadges tags={item.tags} />
                </span>
                <span className="shrink-0 font-bold text-[#0F172A]">${item.price.toFixed(2)}</span>
              </button>
            </li>
          )
        })}
      </ul>

      {preview && !pinned
        ? createPortal(
            <div
              ref={previewCardRef}
              id={`dish-preview-${preview.item.id}`}
              role="tooltip"
              className="dish-pop pointer-events-none fixed z-50 w-[320px] overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200"
              style={{ top: preview.top, left: preview.left, maxHeight: 'calc(100vh - 24px)' }}
            >
              <DishCardBody item={preview.item} />
            </div>,
            document.body,
          )
        : null}

      {pinned
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/70 p-4 sm:items-center"
              onClick={closePinned}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={dialogTitleId}
                className="dish-pop w-full max-w-[320px] overflow-hidden rounded-3xl bg-white shadow-2xl"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-3 px-4 pt-3">
                  <p id={dialogTitleId} className="text-sm font-bold text-[#0F172A]">
                    {pinned.name}
                  </p>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={closePinned}
                    className="rounded-full p-2 text-[#0F172A] hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003EF7]"
                    aria-label={`Close photo card for ${pinned.name}`}
                  >
                    <X size={18} />
                  </button>
                </div>
                <DishCardBody item={pinned} />
              </div>
            </div>,
            document.body,
          )
        : null}
    </section>
  )
}
