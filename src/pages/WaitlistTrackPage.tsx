import { DemoBookingNote } from '../components/DemoVenue'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { SocratesCard } from '../components/SocratesCard'
import { elapsedLabel } from '../lib/dates'
import { estimateWaitMinutes, queuePosition } from '../lib/slots'
import { useStore } from '../lib/store'
import type { WaitlistEntry } from '../types'

export function WaitlistTrackPage() {
  const { id } = useParams()
  const { state, venueById, setWaitlistStatus, lookupWaitlistEntry } = useStore()
  const [entry, setEntry] = useState<WaitlistEntry | undefined>(() =>
    state.waitlist.find((w) => w.id === id && w.guestName),
  )
  const [loading, setLoading] = useState(!entry)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void lookupWaitlistEntry(id ?? '').then((found) => {
      if (cancelled) return
      setEntry(found)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [id, lookupWaitlistEntry, state.version])

  if (loading) {
    return <p className="rounded-3xl bg-white p-6">Looking up that waitlist spot…</p>
  }

  if (!entry) {
    return (
      <div className="rounded-3xl bg-white p-6">
        <h1 className="text-xl font-bold">Waitlist spot not found</h1>
        <Link to="/wait" className="mt-3 inline-block text-sm font-semibold text-[#003EF7]">
          Find your waitlist
        </Link>
      </div>
    )
  }

  const venue = venueById(entry.venueId)
  const position = queuePosition(state.waitlist, entry)
  const wait = venue ? estimateWaitMinutes(venue, state.waitlist, entry.partySize, Math.max(0, position - 1)) : 0
  const ready = entry.status === 'notified'

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <section className="rounded-3xl bg-white p-5 text-center shadow-sm">
        <p className="text-xs font-semibold tracking-[0.18em] text-[#003EF7] uppercase">{venue?.name}</p>
        <h1 className="mt-2 text-2xl font-extrabold">{entry.guestName}</h1>
        <DemoBookingNote venue={venue} />
        <div
          className={`mx-auto mt-5 grid h-36 w-36 place-items-center rounded-full ${
            ready ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
          }`}
        >
          <div>
            <p className="text-4xl font-extrabold">{ready ? 'Ready' : position || '—'}</p>
            <p className="text-xs font-semibold uppercase">{ready ? 'Table ready' : 'In queue'}</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-slate-600">
          {ready
            ? 'Please see the host stand — your table is ready.'
            : `Estimated wait about ${wait} minutes · waiting ${elapsedLabel(entry.joinedAt)}`}
        </p>
        <p className="mt-1 text-sm text-slate-500">Party of {entry.partySize}</p>
        {entry.status === 'waiting' || entry.status === 'notified' ? (
          <button
            type="button"
            onClick={() =>
              void setWaitlistStatus(entry.id, 'cancelled').then(() => setEntry({ ...entry, status: 'cancelled' }))
            }
            className="mt-4 text-sm font-semibold text-rose-600"
          >
            Leave waitlist
          </button>
        ) : (
          <p className="mt-4 text-sm font-semibold capitalize text-slate-500">{entry.status}</p>
        )}
      </section>
      {venue ? <SocratesCard venueSlug={venue.slug} venueName={venue.name} variant="waitlist" /> : null}
    </div>
  )
}
