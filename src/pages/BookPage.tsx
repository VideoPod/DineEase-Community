import { DemoBookingNote, isDemoVenue } from '../components/DemoVenue'
import { GuestPrivacyNote } from '../components/GuestPrivacyNote'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { HoneypotField } from '../components/HoneypotField'
import { addDaysISO, formatShortDate, formatTime, todayISO } from '../lib/dates'
import { allDayBlackout, remainingCovers, slotBlackout, slotsForDate } from '../lib/slots'
import { useStore } from '../lib/store'

const NOTE_CHIPS = ['Window Seat', 'Friday Fish Fry', 'Game Day', 'Anniversary']

export function BookPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { venueBySlug, state, createReservation } = useStore()
  const venue = slug ? venueBySlug(slug) : undefined

  const [guestName, setGuestName] = useState('')
  const [partySize, setPartySize] = useState(2)
  const [date, setDate] = useState(todayISO())
  const [time, setTime] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [website, setWebsite] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const dates = useMemo(() => Array.from({ length: 10 }, (_, i) => addDaysISO(i)), [])

  const dayBlackout = venue ? allDayBlackout(venue, date) : undefined

  const slots = useMemo(() => {
    if (!venue) return []
    return slotsForDate(venue, date).map((slot) => ({
      slot,
      remaining: remainingCovers(venue, state.reservations, date, slot),
      blackout: slotBlackout(venue, date, slot),
    }))
  }, [date, state.reservations, venue])

  if (!venue) return <p className="rounded-2xl bg-white p-6">Venue not found.</p>

  const toggleChip = (chip: string) => {
    setNotes((current) => {
      const parts = current
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
      return parts.includes(chip) ? parts.filter((p) => p !== chip).join(', ') : [...parts, chip].join(', ')
    })
  }

  const submit = async () => {
    setError('')
    if (!guestName.trim()) {
      setError('Please add a name for the reservation.')
      return
    }
    if (dayBlackout) {
      setError(dayBlackout.reason)
      return
    }
    if (!time) {
      setError('Pick an available 30-minute time slot.')
      return
    }
    const blocked = slotBlackout(venue, date, time)
    if (blocked) {
      setError(blocked.reason)
      return
    }
    const remaining = remainingCovers(venue, state.reservations, date, time)
    if (partySize > remaining) {
      setError('That seating no longer has enough covers. Please choose another time.')
      return
    }
    setSaving(true)
    try {
      const reservation = await createReservation({
        venueId: venue.id,
        guestName: guestName.trim(),
        partySize,
        date,
        time,
        notes,
        phone,
        email,
        website,
      })
      navigate(`/booking/${reservation.code}`)
    } catch {
      setError('Could not save that reservation. Please try again.')
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link to={`/venue/${venue.slug}`} className="text-sm font-semibold text-[#003EF7]">
        ← {venue.name}
      </Link>
      <section className="relative rounded-3xl bg-white p-5 shadow-sm">
        <HoneypotField value={website} onChange={setWebsite} />
        <h1 className="text-2xl font-extrabold">Book a table</h1>
        <p className="mt-1 text-sm text-slate-500">Choose a date, party size, and an open 30-minute seating.</p>
        <DemoBookingNote venue={venue} />

        <label className="mt-4 block text-sm font-semibold">
          Name
          <input
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5"
            placeholder="Your name"
          />
        </label>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">
            Party size
            <select
              value={partySize}
              onChange={(e) => setPartySize(Number(e.target.value))}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Date
            <select
              value={date}
              onChange={(e) => {
                setDate(e.target.value)
                setTime('')
              }}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5"
            >
              {dates.map((d) => (
                <option key={d} value={d}>
                  {formatShortDate(d)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {dayBlackout ? (
          <p className="mt-4 rounded-2xl bg-rose-50 px-3 py-3 text-sm font-semibold text-rose-700">
            Booking is closed on this date: {dayBlackout.reason}
          </p>
        ) : (
          <>
            <p className="mt-4 text-sm font-semibold">Available times</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {slots.length === 0 ? <p className="col-span-3 text-sm text-slate-500">Closed this day.</p> : null}
              {slots.map(({ slot, remaining, blackout }) => {
                const disabled = remaining < partySize || Boolean(blackout)
                const selected = time === slot
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={disabled}
                    onClick={() => setTime(slot)}
                    className={`rounded-2xl border px-2 py-2 text-xs font-semibold ${
                      selected
                        ? 'border-[#003EF7] bg-[#003EF7] text-white'
                        : disabled
                          ? 'border-slate-100 bg-slate-50 text-slate-300'
                          : 'border-slate-200 bg-white'
                    }`}
                  >
                    {formatTime(slot)}
                    <span className="mt-0.5 block font-medium opacity-80">
                      {blackout ? blackout.reason : disabled ? 'Full' : `${remaining} left`}
                    </span>
                  </button>
                )
              })}
            </div>
            {slots.some((item) => item.blackout && !item.blackout.allDay) ? (
              <p className="mt-2 text-xs text-slate-500">Some times are blocked for a private event or blackout.</p>
            ) : null}
          </>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">
            Phone (optional)
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5"
            />
          </label>
          <label className="block text-sm font-semibold">
            Email (optional)
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5"
            />
          </label>
        </div>

        <label htmlFor="booking-notes" className="mt-4 block text-sm font-semibold">Notes</label>
        <div className="mt-2 flex flex-wrap gap-2">
          {NOTE_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => toggleChip(chip)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                notes.includes(chip) ? 'bg-[#0F172A] text-white' : 'bg-slate-100'
              }`}
            >
              {chip}
            </button>
          ))}
        </div>
        <textarea
          id="booking-notes"
          aria-label="Notes for the host"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="mt-2 w-full rounded-2xl border border-slate-200 px-3 py-2.5 text-sm"
          rows={3}
          placeholder="Anything the host should know"
        />

        {error ? <p className="mt-3 text-sm font-semibold text-rose-600">{error}</p> : null}

        <GuestPrivacyNote />
        <button
          type="button"
          disabled={saving || Boolean(dayBlackout)}
          onClick={() => void submit()}
          className="mt-4 w-full rounded-2xl bg-[#003EF7] py-3 text-sm font-bold text-white hover:bg-[#0029B8] disabled:bg-slate-300"
        >
          {saving ? 'Confirming…' : dayBlackout ? 'Booking closed' : isDemoVenue(venue) ? 'Save practice reservation' : 'Confirm reservation'}
        </button>
      </section>
    </div>
  )
}
