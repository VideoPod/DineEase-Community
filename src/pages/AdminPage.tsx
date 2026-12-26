import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminFeaturedMenu } from '../components/AdminFeaturedMenu'
import { appPath } from '../lib/api'
import {
  clearOwnerKey,
  hasDemoPassphrase,
  isOwnerUnlocked,
  saveDemoPassphrase,
  saveOwnerKey,
} from '../lib/owner'
import { telHref } from '../lib/phone'
import {
  loadSignups,
  updateSignupStatus,
  verifyOwnerKey,
  type RestaurantSignup,
} from '../lib/signups'
import { useStore } from '../lib/store'

function ContactBlock({
  title,
  name,
  phone,
  email,
}: {
  title: string
  name: string
  phone: string
  email: string
}) {
  return (
    <div className="rounded-2xl bg-[#F8F9FC] p-3">
      <p className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">{title}</p>
      <p className="mt-1 font-semibold">{name || '—'}</p>
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        {phone ? (
          <a href={telHref(phone)} className="font-semibold text-[#003EF7]">
            {phone}
          </a>
        ) : null}
        {email ? (
          <a href={`mailto:${email}`} className="font-semibold text-[#003EF7]">
            {email}
          </a>
        ) : null}
      </div>
    </div>
  )
}

export function AdminPage() {
  const { mode, state, addVenue, deleteVenue, refreshState } = useStore()
  const php = mode === 'php'
  const [unlocked, setUnlocked] = useState(isOwnerUnlocked)
  const [code, setCode] = useState('')
  const [confirmCode, setConfirmCode] = useState('')
  const [lockError, setLockError] = useState('')
  const demoNeedsSetup = !php && !hasDemoPassphrase()
  const [signups, setSignups] = useState<RestaurantSignup[]>([])
  const [loadError, setLoadError] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('Green Bay, WI')
  const [phone, setPhone] = useState('')
  const [tagline, setTagline] = useState('')
  const [hoursNote, setHoursNote] = useState('')
  const [tableCount, setTableCount] = useState('8')
  const [hostPin, setHostPin] = useState('')
  const [venueError, setVenueError] = useState('')
  const [copied, setCopied] = useState('')
  const [pendingDelete, setPendingDelete] = useState('')
  const addVenueRef = useRef<HTMLElement | null>(null)

  const reloadSignups = async () => {
    try {
      setSignups(await loadSignups(php))
      setLoadError('')
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load signups')
    }
  }

  useEffect(() => {
    if (!unlocked) return
    void reloadSignups()
    void refreshState()
  }, [unlocked, php])

  const incoming = useMemo(
    () => signups.filter((entry) => (showArchived ? entry.status === 'archived' : entry.status !== 'archived')),
    [showArchived, signups],
  )

  const unlock = async () => {
    setLockError('')
    const entered = code.trim()
    if (!entered) {
      setLockError(php ? 'Invalid owner code' : 'Enter a demo admin passphrase.')
      return
    }
    if (demoNeedsSetup) {
      if (entered.length < 8) {
        setLockError('Use at least 8 characters for the demo passphrase.')
        return
      }
      if (entered !== confirmCode.trim()) {
        setLockError('Those passphrases do not match.')
        return
      }
      saveDemoPassphrase(entered)
    }
    const result = await verifyOwnerKey(entered, php)
    if (!result.ok) {
      setLockError(result.error === 'Invalid owner code' || !result.error ? 'Invalid owner code' : result.error)
      return
    }
    saveOwnerKey(entered)
    setUnlocked(true)
    setCode('')
    setConfirmCode('')
  }

  const copyUrl = async (label: string, path: string) => {
    const url = `${window.location.origin}${appPath(path)}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(label)
    } catch {
      setCopied(url)
    }
  }

  const prefill = async (signup: RestaurantSignup) => {
    setName(signup.restaurantName)
    setCity(signup.cityState || 'Green Bay, WI')
    setAddress(signup.streetAddress || signup.cityState || '')
    setPhone(signup.restaurantPhone || signup.managerPhone || signup.ownerPhone)
    setTagline(signup.cuisine || 'Neighborhood dining')
    setHoursNote(signup.hours || '')
    setTableCount(signup.tableCount ? String(signup.tableCount) : '8')
    setHostPin('')
    setSignups(await updateSignupStatus(signup.id, 'approved', php))
    window.setTimeout(() => addVenueRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md rounded-3xl bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold tracking-[0.18em] text-[#003EF7] uppercase">Owner Admin</p>
        <h1 className="mt-2 text-2xl font-extrabold">
          {demoNeedsSetup ? 'Set a demo admin passphrase' : 'Unlock DineEase admin'}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {php
            ? 'Enter the owner master code to review restaurant signups and venues.'
            : demoNeedsSetup
              ? 'This preview has no PHP backend. Choose a passphrase stored only in this browser.'
              : 'Enter the demo admin passphrase saved in this browser.'}
        </p>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          type="password"
          autoComplete="off"
          placeholder={php ? 'Owner code' : 'Demo passphrase'}
          className="mt-4 w-full rounded-2xl border border-slate-200 px-3 py-2.5"
        />
        {demoNeedsSetup ? (
          <input
            value={confirmCode}
            onChange={(e) => setConfirmCode(e.target.value)}
            type="password"
            autoComplete="off"
            placeholder="Confirm demo passphrase"
            className="mt-3 w-full rounded-2xl border border-slate-200 px-3 py-2.5"
          />
        ) : null}
        {lockError ? <p className="mt-2 text-sm font-semibold text-rose-600">{lockError}</p> : null}
        <button
          type="button"
          onClick={() => void unlock()}
          className="mt-4 w-full rounded-2xl bg-[#003EF7] py-3 text-sm font-bold text-white"
        >
          {demoNeedsSetup ? 'Save passphrase and unlock' : 'Unlock admin'}
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-[#0F172A] p-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-[#FFB612] uppercase">Owner Admin</p>
            <h1 className="mt-2 text-3xl font-extrabold">Restaurant signups & venues</h1>
            <p className="mt-2 text-sm text-slate-300">
              Persistence: {php ? 'PHP JSON on this host' : 'this browser (demo / localStorage)'}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              clearOwnerKey()
              setUnlocked(false)
            }}
            className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold"
          >
            Lock
          </button>
        </div>
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Incoming Signups</h2>
          <button type="button" onClick={() => setShowArchived((value) => !value)} className="text-sm font-semibold text-[#003EF7]">
            {showArchived ? 'Show incoming' : 'Show archived'}
          </button>
        </div>
        {loadError ? <p className="mt-2 text-sm font-semibold text-rose-600">{loadError}</p> : null}
        {incoming.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{showArchived ? 'No archived signups.' : 'No incoming restaurant signups yet.'}</p>
        ) : (
          <div className="mt-4 space-y-3">
            {incoming.map((signup) => (
              <article key={signup.id} className="rounded-2xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold">{signup.restaurantName}</h3>
                    <p className="text-sm text-slate-500">
                      {signup.cityState}
                      {signup.tableCount ? ` · about ${signup.tableCount} tables/seats` : ''}
                      {` · ${signup.status}`}
                    </p>
                  </div>
                  <p className="text-xs text-slate-400">{new Date(signup.createdAt).toLocaleString()}</p>
                </div>
                {signup.notes ? <p className="mt-2 text-sm text-slate-600">{signup.notes}</p> : null}
                {signup.websiteUrl || signup.streetAddress || signup.restaurantPhone || signup.hours || signup.cuisine ? (
                  <div className="mt-3 rounded-2xl bg-[#F8F9FC] p-3 text-sm">
                    {signup.websiteUrl ? (
                      <p>
                        <a
                          href={signup.websiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-[#003EF7]"
                        >
                          {signup.websiteUrl}
                        </a>
                        <span
                          className={`ml-2 inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                            signup.allowSiteImport ? 'bg-[#006400]/10 text-[#006400]' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {signup.allowSiteImport ? 'Public-info permission granted' : 'No public-info permission'}
                        </span>
                      </p>
                    ) : signup.allowSiteImport ? (
                      <p className="text-xs font-semibold text-[#006400]">Public-info permission granted</p>
                    ) : null}
                    {signup.streetAddress ? <p className="mt-1">Street address: {signup.streetAddress}</p> : null}
                    {signup.restaurantPhone ? (
                      <p className="mt-1">
                        Restaurant phone:{' '}
                        <a href={telHref(signup.restaurantPhone)} className="font-semibold text-[#003EF7]">
                          {signup.restaurantPhone}
                        </a>
                      </p>
                    ) : null}
                    {signup.hours ? <p className="mt-1">Hours: {signup.hours}</p> : null}
                    {signup.cuisine ? <p className="mt-1">Food style: {signup.cuisine}</p> : null}
                  </div>
                ) : null}
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <ContactBlock title="Business Owner" name={signup.ownerName} phone={signup.ownerPhone} email={signup.ownerEmail} />
                  <ContactBlock
                    title={signup.managerSameAsOwner ? 'Project Manager · same as owner' : 'Project Manager / Point of Contact'}
                    name={signup.managerName}
                    phone={signup.managerPhone}
                    email={signup.managerEmail}
                  />
                </div>
                {signup.status !== 'archived' ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void prefill(signup)}
                      className="rounded-full bg-[#003EF7] px-4 py-2 text-sm font-semibold text-white"
                    >
                      Approve & Prefill Venue
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateSignupStatus(signup.id, 'archived', php).then(setSignups)}
                      className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold"
                    >
                      Archive
                    </button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>

      <section ref={addVenueRef} className="scroll-mt-24 rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold">+ Add New Venue</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="block text-sm font-semibold">
            Restaurant name
            <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            City & State
            <input value={city} onChange={(e) => setCity(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            Address
            <input value={address} onChange={(e) => setAddress(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            Venue phone
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            Short tagline
            <input value={tagline} onChange={(e) => setTagline(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            Typical hours
            <input
              value={hoursNote}
              onChange={(e) => setHoursNote(e.target.value)}
              placeholder="Tue–Sun 11am–9pm"
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal"
            />
          </label>
          <label className="block text-sm font-semibold">
            Tables
            <input value={tableCount} onChange={(e) => setTableCount(e.target.value.replace(/\D/g, ''))} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            4-digit host PIN
            <input
              value={hostPin}
              onChange={(e) => setHostPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal"
            />
          </label>
        </div>
        {venueError ? <p className="mt-2 text-sm font-semibold text-rose-600">{venueError}</p> : null}
        <button
          type="button"
          onClick={() => {
            setVenueError('')
            if (!name.trim() || !/^\d{4}$/.test(hostPin)) {
              setVenueError('Restaurant name and a 4-digit host PIN are required.')
              return
            }
            void addVenue({
              name: name.trim(),
              address: address.trim() || city.trim() || 'Green Bay, WI',
              city: city.trim() || 'Green Bay, WI',
              phone: phone.trim(),
              tagline: tagline.trim() || 'Neighborhood dining',
              hoursNote: hoursNote.trim(),
              tableCount: Number(tableCount) || 8,
              hostPin,
            })
              .then(() => {
                setName('')
                setAddress('')
                setPhone('')
                setTagline('')
                setHoursNote('')
              })
              .catch((error: unknown) => {
                setVenueError(error instanceof Error ? error.message : 'Could not add venue')
              })
          }}
          className="mt-3 rounded-full bg-[#006400] px-4 py-2 text-sm font-semibold text-white"
        >
          Add venue
        </button>
      </section>

      <AdminFeaturedMenu venues={state.venues} />

      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold">Active venues</h2>
        {copied ? <p className="mt-2 text-sm font-semibold text-[#006400]">Copied {copied}</p> : null}
        <div className="mt-3 space-y-3">
          {state.venues.map((venue) => (
            <article key={venue.id} className="rounded-2xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold">{venue.name}</h3>
                  <p className="text-sm text-slate-500">{venue.address}</p>
                </div>
                <Link to={`/venue/${venue.slug}`} className="text-sm font-semibold text-[#003EF7]">
                  Open
                </Link>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void copyUrl(`${venue.name} guest URL`, `/venue/${venue.slug}`)}
                  className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold"
                >
                  {copied === `${venue.name} guest URL` ? 'Copied guest URL' : 'Copy guest URL'}
                </button>
                <button
                  type="button"
                  onClick={() => void copyUrl(`${venue.name} host URL`, `/host/${venue.slug}`)}
                  className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold"
                >
                  {copied === `${venue.name} host URL` ? 'Copied host URL' : 'Copy host URL'}
                </button>
                {pendingDelete === venue.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        void deleteVenue(venue.id)
                          .then(() => setPendingDelete(''))
                          .catch((error: unknown) => {
                            setVenueError(error instanceof Error ? error.message : 'Could not delete venue')
                            setPendingDelete('')
                          })
                      }}
                      className="rounded-full bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Confirm delete
                    </button>
                    <button type="button" onClick={() => setPendingDelete('')} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold">
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPendingDelete(venue.id)}
                    className="rounded-full border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700"
                  >
                    Delete
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
