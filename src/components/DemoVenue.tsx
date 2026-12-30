import type { Venue } from '../types'

export const LEGACY_VENUE_SLUGS: Record<string, string> = {
  "krolls-east": "golden-curd-supper-club",
  "hinterland-brewery": "bay-beach-brewhouse",
  "cheesehead-cantina": "fox-river-lantern-cantina",
  "the-sardine-can": "marbled-perch-tavern"
}

export const DEADHEAD_DEMO_LABEL = 'Private demo — not open to the public. Bookings are for practice only.'

export function isDemoVenue(venue: Pick<Venue, 'id' | 'isDemo'> | undefined): boolean {
  if (!venue) return false
  if (venue.isDemo !== undefined) return venue.isDemo
  // Keep existing demo venues labeled until any older stored records are updated.
  return ['ven_krolls', 'ven_hinterland', 'ven_cantina', 'ven_sardine', 'ven_deadhead'].includes(venue.id)
}

export function demoVenueText(venue?: Pick<Venue, 'id' | 'demoLabel'>): string {
  if (!venue) return 'Demo restaurant'
  if (venue.demoLabel) return venue.demoLabel
  if (venue.id === 'ven_deadhead') return DEADHEAD_DEMO_LABEL
  return 'Demo restaurant'
}

export function DemoVenueLabel({ venue }: { venue?: Venue }) {
  if (!isDemoVenue(venue)) return null
  return (
    <span className="mt-2 flex w-fit items-center rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
      {demoVenueText(venue)}
    </span>
  )
}

export function DemoBookingNote({ venue }: { venue?: Venue }) {
  if (!isDemoVenue(venue)) return null
  const text =
    venue?.demoLabel ||
    (venue?.id === 'ven_deadhead'
      ? DEADHEAD_DEMO_LABEL
      : 'This is a demo restaurant — bookings are for practice only.')
  return (
    <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-slate-700">
      {text}
    </p>
  )
}
