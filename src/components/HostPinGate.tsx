import { createContext, useContext, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { isFourDigitPin, isHostUnlocked } from '../lib/hostPin'
import { useStore } from '../lib/store'
import { DEFAULT_HOST_PIN, type Venue } from '../types'

const HostLockContext = createContext<() => void>(() => undefined)

export function useHostLock(): () => void {
  return useContext(HostLockContext)
}

export function HostPinGate({ venue, children }: { venue: Venue; children: ReactNode }) {
  const { unlockHostDashboard, lockHostDashboard } = useStore()
  const [unlocked, setUnlocked] = useState(() => isHostUnlocked(venue.id))
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const lock = () => {
    void lockHostDashboard(venue.id)
    setUnlocked(false)
    setPin('')
    setError('')
  }

  if (unlocked) {
    return <HostLockContext.Provider value={lock}>{children}</HostLockContext.Provider>
  }

  const submit = async () => {
    if (!isFourDigitPin(pin)) {
      setError('Enter the 4-digit host PIN.')
      return
    }
    setSaving(true)
    const ok = await unlockHostDashboard(venue.id, pin)
    setSaving(false)
    if (!ok) {
      setError('That PIN does not match this venue.')
      return
    }
    setUnlocked(true)
  }

  const showDefaultHint = venue.hostPin === DEFAULT_HOST_PIN || venue.defaultPinHint === true

  return (
    <div className="mx-auto max-w-md rounded-3xl bg-white p-6 shadow-sm">
      <p className="text-xs font-semibold tracking-[0.18em] text-[#003EF7] uppercase">Host stand</p>
      <h1 className="mt-2 text-2xl font-extrabold">{venue.name}</h1>
      <p className="mt-2 text-sm text-slate-500">Enter the 4-digit PIN to open this venue dashboard.</p>
      {showDefaultHint ? (
        <p className="mt-3 rounded-2xl bg-[#F8F9FC] px-3 py-2 text-sm text-slate-600">
          Default demo PIN: 1234 — change anytime in Menu & Hours
        </p>
      ) : null}
      <label className="mt-4 block text-sm font-semibold">
        Host PIN
        <input
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          inputMode="numeric"
          autoComplete="off"
          className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 tracking-[0.4em]"
          placeholder="••••"
        />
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
      <Link to="/host" className="mt-3 inline-block text-sm font-semibold text-[#003EF7]">
        ← All venues
      </Link>
    </div>
  )
}
