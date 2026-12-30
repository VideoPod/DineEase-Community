import { Eye, EyeOff } from 'lucide-react'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { isFourDigitPin, isHostUnlocked } from '../lib/hostPin'
import { useStore } from '../lib/store'
import { type Venue } from '../types'

const HostLockContext = createContext<() => void>(() => undefined)

export function useHostLock(): () => void {
  return useContext(HostLockContext)
}

export function HostPinGate({ venue, children }: { venue: Venue; children: ReactNode }) {
  const { unlockHostDashboard, lockHostDashboard } = useStore()
  const [unlocked, setUnlocked] = useState(() => isHostUnlocked(venue.id))
  const [pin, setPin] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const hasPin = Boolean(venue.pinSet || venue.hostPin)

  const lock = () => {
    void lockHostDashboard(venue.id)
    setUnlocked(false)
    setPin('')
    setShowPin(false)
    setError('')
  }

  if (unlocked) {
    return <HostLockContext.Provider value={lock}>{children}</HostLockContext.Provider>
  }

  const submit = async () => {
    if (!hasPin) {
      setError("This venue's PIN hasn't been set yet — ask the DineEase owner.")
      return
    }
    if (!isFourDigitPin(pin)) {
      setError('Enter the 4-digit host PIN.')
      return
    }
    setSaving(true)
    const result = await unlockHostDashboard(venue.id, pin)
    setSaving(false)
    if (!result.ok) {
      setError(result.error || 'That PIN does not match this venue.')
      return
    }
    setShowPin(false)
    setUnlocked(true)
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl bg-white p-6 shadow-sm">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#003EF7] uppercase">Host stand</p>
      <h1 className="mt-2 text-2xl font-extrabold">{venue.name}</h1>
      {hasPin ? (
        <>
          <p className="mt-2 text-sm text-slate-500">Enter the 4-digit PIN to open this venue dashboard.</p>
          <label className="mt-4 block text-sm font-semibold">
            Host PIN
            <div className="relative mt-1">
              <input
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="off"
                className="w-full rounded-2xl border border-slate-200 py-2.5 pr-28 pl-3 tracking-[0.4em]"
                placeholder="••••"
              />
              <button
                type="button"
                onClick={() => setShowPin((visible) => !visible)}
                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                aria-pressed={showPin}
                className="absolute inset-y-1.5 right-1.5 inline-flex items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                {showPin ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                <span>{showPin ? 'Hide PIN' : 'Show PIN'}</span>
              </button>
            </div>
          </label>
          {error ? <p className="mt-3 text-sm font-semibold text-rose-600">{error}</p> : null}
          <button
            type="button"
            onClick={() => void submit()}
            disabled={saving}
            className="mt-4 w-full rounded-2xl bg-[#003EF7] py-3 text-sm font-bold text-white hover:bg-[#0029B8]"
          >
            Unlock dashboard
          </button>
        </>
      ) : (
        <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-slate-700">
          This venue&apos;s PIN hasn&apos;t been set yet — ask the DineEase owner.
        </p>
      )}
      <Link to="/host" className="mt-4 inline-block text-sm font-semibold text-[#003EF7]">
        ← All venues
      </Link>
    </div>
  )
}
