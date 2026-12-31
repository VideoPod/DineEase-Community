import { DemoBookingNote, isDemoVenue } from '../components/DemoVenue'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { StatusBadge, reservationTone } from '../components/Badges'
import { SocratesCard } from '../components/SocratesCard'
import { formatLongDate, formatTime } from '../lib/dates'
import { useStore } from '../lib/store'
import type { Reservation } from '../types'

export function BookingPage() {
  const { code } = useParams()
  const { state, venueById, setReservationStatus, lookupReservation } = useStore()
  const [reservation, setReservation] = useState<Reservation | undefined>(() =>
    state.reservations.find((r) => r.code.toLowerCase() === (code ?? '').toLowerCase() && r.guestName),
  )
  const [loading, setLoading] = useState(!reservation)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void lookupReservation(code ?? '').then((found) => {
      if (cancelled) return
      setReservation(found)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [code, lookupReservation, state.version])

  if (loading) {
    return <p className="rounded-3xl bg-white p-6 shadow-sm">Looking up that reservation…</p>
  }

  if (!reservation) {
    return (
      <div className="rounded-3xl bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold">Reservation not found</h1>
        <Link to="/manage" className="mt-3 inline-block text-sm font-semibold text-[#003EF7]">
          Look up a booking
        </Link>
      </div>
    )
  }

  const venue = venueById(reservation.venueId)
  const canCancel = reservation.status === 'pending' || reservation.status === 'confirmed'

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold tracking-[0.18em] text-[#003EF7] uppercase">{isDemoVenue(venue) ? 'Practice reservation' : 'Reservation confirmed'}</p>
        <h1 className="mt-2 text-3xl font-extrabold">{reservation.code}</h1>
        <DemoBookingNote venue={venue} />
        <div className="mt-3">
          <StatusBadge tone={reservationTone(reservation.status)}>{isDemoVenue(venue) && reservation.status === 'confirmed' ? 'practice only' : reservation.status}</StatusBadge>
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Venue</dt>
            <dd className="font-semibold">{venue?.name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Guest</dt>
            <dd className="font-semibold">{reservation.guestName}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">When</dt>
            <dd className="font-semibold">
              {formatLongDate(reservation.date)} · {formatTime(reservation.time)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Party</dt>
            <dd className="font-semibold">{reservation.partySize}</dd>
          </div>
          {reservation.notes ? (
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Notes</dt>
              <dd className="text-right font-semibold">{reservation.notes}</dd>
            </div>
          ) : null}
        </dl>
        {canCancel ? (
          <button
            type="button"
            onClick={() =>
              void setReservationStatus(reservation.id, 'cancelled').then(() =>
                setReservation({ ...reservation, status: 'cancelled' }),
              )
            }
            className="mt-5 w-full rounded-2xl border border-rose-200 py-2.5 text-sm font-semibold text-rose-600"
          >
            Cancel reservation
          </button>
        ) : null}
      </section>
      {venue ? <SocratesCard venueSlug={venue.slug} venueName={venue.name} variant="booking" /> : null}
    </div>
  )
}
