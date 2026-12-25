import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { StatusBadge, reservationTone, waitlistTone } from '../components/Badges'
import { formatShortDate, formatTime } from '../lib/dates'
import { readGuestRefs } from '../lib/storage'
import { useStore } from '../lib/store'
import type { Reservation, WaitlistEntry } from '../types'

export function ManagePage() {
  const { venueById, lookupReservation } = useStore()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [mine, setMine] = useState<Reservation[]>([])
  const bookingKey = readGuestRefs('booking').join('|')

  useEffect(() => {
    let cancelled = false
    const bookingCodes = bookingKey ? bookingKey.split('|') : []
    void Promise.all(bookingCodes.map((item) => lookupReservation(item))).then((rows) => {
      if (!cancelled) setMine(rows.filter((row): row is Reservation => Boolean(row)))
    })
    return () => {
      cancelled = true
    }
  }, [bookingKey, lookupReservation])

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h1 className="text-2xl font-extrabold">Manage a booking</h1>
        <p className="mt-1 text-sm text-slate-500">Enter the confirmation code from your reservation.</p>
        <div className="mt-4 flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="DE-XXXXXX"
            className="flex-1 rounded-2xl border border-slate-200 px-3 py-2.5"
          />
          <button
            type="button"
            onClick={() => navigate(`/booking/${code.trim()}`)}
            className="rounded-2xl bg-[#003EF7] px-4 py-2 text-sm font-semibold text-white"
          >
            Look up
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-bold">Your recent bookings</h2>
        {mine.length === 0 ? <p className="text-sm text-slate-500">No bookings saved on this device yet.</p> : null}
        {mine.map((reservation) => (
          <Link
            key={reservation.id}
            to={`/booking/${reservation.code}`}
            className="block rounded-3xl bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="font-bold">{venueById(reservation.venueId)?.name}</p>
              <StatusBadge tone={reservationTone(reservation.status)}>{reservation.status}</StatusBadge>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {reservation.code} · {formatShortDate(reservation.date)} · {formatTime(reservation.time)} · party of{' '}
              {reservation.partySize}
            </p>
          </Link>
        ))}
      </section>
    </div>
  )
}

export function WaitlistLookupPage() {
  const { venueById, lookupWaitlistEntry } = useStore()
  const waitlistKey = readGuestRefs('waitlist').join('|')
  const [mine, setMine] = useState<WaitlistEntry[]>([])

  useEffect(() => {
    let cancelled = false
    const ids = waitlistKey ? waitlistKey.split('|') : []
    void Promise.all(ids.map((id) => lookupWaitlistEntry(id))).then((rows) => {
      if (!cancelled) setMine(rows.filter((row): row is WaitlistEntry => Boolean(row)))
    })
    return () => {
      cancelled = true
    }
  }, [waitlistKey, lookupWaitlistEntry])

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h1 className="text-2xl font-extrabold">Your live waitlist</h1>
        <p className="mt-1 text-sm text-slate-500">Walk-in spots saved on this phone appear here.</p>
      </section>
      {mine.length === 0 ? (
        <p className="text-sm text-slate-500">Join a waitlist from any venue page to track your place in line.</p>
      ) : null}
      {mine.map((entry) => (
        <Link key={entry.id} to={`/wait/${entry.id}`} className="block rounded-3xl bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <p className="font-bold">{venueById(entry.venueId)?.name}</p>
            <StatusBadge tone={waitlistTone(entry.status)}>{entry.status}</StatusBadge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {entry.guestName} · party of {entry.partySize}
          </p>
        </Link>
      ))}
    </div>
  )
}
