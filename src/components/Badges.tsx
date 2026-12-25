import type { ReservationStatus, Venue, WaitlistStatus } from '../types'

export function StatusBadge({
  tone,
  children,
}: {
  tone: 'ok' | 'wait' | 'bad' | 'navy'
  children: string
}) {
  const cls =
    tone === 'ok'
      ? 'bg-emerald-100 text-emerald-800'
      : tone === 'wait'
        ? 'bg-amber-100 text-amber-800'
        : tone === 'bad'
          ? 'bg-rose-100 text-rose-800'
          : 'bg-slate-200 text-slate-700'
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>{children}</span>
}

export function reservationTone(status: ReservationStatus): 'ok' | 'wait' | 'bad' | 'navy' {
  if (status === 'confirmed' || status === 'seated' || status === 'completed') return 'ok'
  if (status === 'pending') return 'wait'
  if (status === 'declined' || status === 'cancelled' || status === 'no-show') return 'bad'
  return 'navy'
}

export function waitlistTone(status: WaitlistStatus): 'ok' | 'wait' | 'bad' | 'navy' {
  if (status === 'seated' || status === 'notified') return 'ok'
  if (status === 'waiting') return 'wait'
  return 'bad'
}

export function VenueBadges({ venue }: { venue: Venue }) {
  return (
    <div className="flex flex-wrap gap-2">
      {venue.badges.includes('packers-gameday') || venue.packersGameDayMode ? (
        <span className="rounded-full bg-[#006400] px-2.5 py-1 text-xs font-semibold text-white">Packers Game Day</span>
      ) : null}
      {venue.badges.includes('friday-fish-fry') || venue.fridayFishFryMode ? (
        <span className="rounded-full bg-[#FFB612] px-2.5 py-1 text-xs font-semibold text-[#0F172A]">Friday Fish Fry</span>
      ) : null}
    </div>
  )
}
