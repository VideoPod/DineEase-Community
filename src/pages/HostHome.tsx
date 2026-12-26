import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { isFourDigitPin, readHostAuth } from '../lib/hostPin'
import { isOwnerUnlocked } from '../lib/owner'
import { venueWaitEstimate } from '../lib/slots'
import { useStore } from '../lib/store'

export function HostHome() {
  const { state, addVenue, resetDemo, mode, unlockHostDashboard } = useStore()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [tagline, setTagline] = useState('')
  const [newPin, setNewPin] = useState('')
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')
  const needsPhpUnlock = mode === 'php' && !readHostAuth()
  const canAddVenue = mode !== 'php' || isOwnerUnlocked()

  const unlockForHostHome = async () => {
    if (!isFourDigitPin(pin)) {
      setPinError('Enter a 4-digit venue host PIN.')
      return
    }
    for (const venue of state.venues) {
      if (venue.pinSet === false || (!venue.hostPin && venue.pinSet !== true)) continue
      const result = await unlockHostDashboard(venue.id, pin)
      if (result.ok) {
        setPinError('')
        return
      }
      if (result.error?.includes('Too many PIN attempts')) {
        setPinError(result.error)
        return
      }
    }
    setPinError('That PIN does not match a venue.')
  }

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-[#0F172A] p-5 text-white">
        <p className="text-xs font-semibold tracking-[0.18em] text-[#FFB612] uppercase">Host stand</p>
        <h1 className="mt-2 text-3xl font-extrabold">DineEase dashboard</h1>
        <p className="mt-2 text-sm text-slate-300">
          Choose a venue to manage reservations, the floor plan, and the live waitlist.
          Persistence: {mode === 'php' ? 'PHP JSON on this host' : 'this browser (demo / localStorage)'}.
        </p>
      </section>

      {needsPhpUnlock ? (
        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="font-bold">Unlock host tools</h2>
          <p className="mt-1 text-sm text-slate-500">Enter a venue host PIN to add a venue or reset demo data.</p>
          <div className="mt-3 flex gap-2">
            <input
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              inputMode="numeric"
              autoComplete="off"
              placeholder="••••"
              className="flex-1 rounded-2xl border border-slate-200 px-3 py-2.5 tracking-[0.4em]"
            />
            <button
              type="button"
              onClick={() => void unlockForHostHome()}
              className="rounded-2xl bg-[#003EF7] px-4 py-2 text-sm font-semibold text-white"
            >
              Unlock
            </button>
          </div>
          {pinError ? <p className="mt-2 text-sm font-semibold text-rose-600">{pinError}</p> : null}
        </section>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        {state.venues.map((venue) => {
          const waiting = state.waitlist.filter(
            (w) => w.venueId === venue.id && (w.status === 'waiting' || w.status === 'notified'),
          ).length
          return (
            <Link key={venue.id} to={`/host/${venue.slug}`} className="rounded-3xl bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold">{venue.name}</h2>
              <p className="mt-1 text-sm text-slate-500">{venue.address}</p>
              <p className="mt-3 text-sm">
                Waitlist {waiting} · estimate {venueWaitEstimate(venue, state.waitlist) || 0} min
              </p>
            </Link>
          )
        })}
      </div>

      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="font-bold">Add a venue</h2>
        {canAddVenue ? null : (
          <p className="mt-2 text-sm text-slate-500">
            Adding a venue on this host requires the owner master code.{' '}
            <Link to="/admin" className="font-semibold text-[#003EF7]">
              Open Owner Admin
            </Link>
            .
          </p>
        )}
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Venue name"
            className="rounded-2xl border border-slate-200 px-3 py-2.5"
          />
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Address"
            className="rounded-2xl border border-slate-200 px-3 py-2.5"
          />
          <input
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Short tagline"
            className="rounded-2xl border border-slate-200 px-3 py-2.5"
          />
          <input
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="4-digit host PIN"
            className="rounded-2xl border border-slate-200 px-3 py-2.5"
          />
        </div>
        <button
          type="button"
          disabled={!canAddVenue}
          onClick={() => {
            if (!name.trim() || !canAddVenue || !/^\d{4}$/.test(newPin)) return
            void addVenue({
              name: name.trim(),
              address: address.trim() || 'Green Bay, WI',
              tagline: tagline.trim() || 'Neighborhood dining',
              hostPin: newPin,
            }).then((venue) => navigate(`/host/${venue.slug}`))
          }}
          className="mt-3 rounded-full bg-[#003EF7] px-4 py-2 text-sm font-semibold text-white disabled:bg-slate-300"
        >
          Create venue
        </button>
      </section>

      <button
        type="button"
        onClick={() => {
          if (needsPhpUnlock) return
          void resetDemo()
        }}
        className="text-sm font-semibold text-slate-500 underline"
      >
        Reset Green Bay demo data
      </button>
    </div>
  )
}
