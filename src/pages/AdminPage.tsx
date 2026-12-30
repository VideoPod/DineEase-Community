import { Eye, EyeOff } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminFeaturedMenu } from '../components/AdminFeaturedMenu'
import { appPath } from '../lib/api'
import { slugify } from '../lib/ids'
import {
  clearOwnerKey,
  hasDemoPassphrase,
  isOwnerUnlocked,
  saveDemoPassphrase,
  saveOwnerKey,
} from '../lib/owner'
import { telHref } from '../lib/phone'
import {
  approveSignup,
  buildChangesMessage,
  buildWelcomeMessage,
  generateCleanHostPin,
  loadSignups,
  requestSignupChanges,
  updateSignupStatus,
  verifyOwnerKey,
  type RestaurantSignup,
  type SignupStatus,
} from '../lib/signups'
import { useStore } from '../lib/store'

type SignupFilter = 'active' | 'new' | 'needs_changes' | 'approved' | 'archived'

type CardFeedback = {
  kind: 'approved' | 'changes' | 'error'
  message: string
  mailed?: boolean
}

function statusBadgeMeta(status: SignupStatus): { label: string; className: string } {
  switch (status) {
    case 'approved':
      return { label: 'Live / Approved', className: 'bg-emerald-100 text-emerald-800' }
    case 'needs_changes':
      return { label: 'Needs Changes', className: 'bg-amber-100 text-amber-900' }
    case 'archived':
      return { label: 'Archived', className: 'bg-slate-200 text-slate-700' }
    default:
      return { label: 'Pending Review', className: 'bg-[#003EF7]/10 text-[#003EF7]' }
  }
}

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
  const { mode, state, addVenue, deleteVenue, setVenuePin, refreshState } = useStore()
  const php = mode === 'php'
  const [unlocked, setUnlocked] = useState(isOwnerUnlocked)
  const [code, setCode] = useState('')
  const [confirmCode, setConfirmCode] = useState('')
  const [showCode, setShowCode] = useState(false)
  const [lockError, setLockError] = useState('')
  const demoNeedsSetup = !php && !hasDemoPassphrase()
  const [signups, setSignups] = useState<RestaurantSignup[]>([])
  const [loadError, setLoadError] = useState('')
  const [filter, setFilter] = useState<SignupFilter>('active')
  const [busyId, setBusyId] = useState('')
  const [noteOpenId, setNoteOpenId] = useState('')
  const [noteDraft, setNoteDraft] = useState('')
  const [feedbackById, setFeedbackById] = useState<Record<string, CardFeedback>>({})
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
  const [editingPinVenue, setEditingPinVenue] = useState('')
  const [pinDraft, setPinDraft] = useState('')
  const [showPinDraft, setShowPinDraft] = useState(false)
  const [pinNotice, setPinNotice] = useState('')
  const [pinError, setPinError] = useState('')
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

  const counts = useMemo(() => {
    let active = 0
    let pending = 0
    let needsChanges = 0
    let approved = 0
    let archived = 0
    for (const entry of signups) {
      if (entry.status === 'archived') {
        archived += 1
      } else {
        active += 1
        if (entry.status === 'approved') approved += 1
        else if (entry.status === 'needs_changes') needsChanges += 1
        else pending += 1
      }
    }
    return { active, pending, needsChanges, approved, archived }
  }, [signups])

  const visibleSignups = useMemo(() => {
    if (filter === 'active') return signups.filter((entry) => entry.status !== 'archived')
    return signups.filter((entry) => entry.status === filter)
  }, [filter, signups])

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
    setShowCode(false)
  }

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(label)
    } catch {
      setCopied(label)
    }
  }

  const copyUrl = async (label: string, path: string) => {
    const url = `${window.location.origin}${appPath(path)}`
    await copyText(label, url)
  }

  const handleApproveAndGoLive = async (signup: RestaurantSignup) => {
    setBusyId(signup.id)
    setFeedbackById((prev) => {
      const next = { ...prev }
      delete next[signup.id]
      return next
    })
    try {
      let result
      if (php) {
        result = await approveSignup(signup.id, true)
        await refreshState()
      } else {
        const targetSlug = signup.venueSlug || slugify(signup.restaurantName)
        const targetLower = signup.restaurantName.trim().toLowerCase()
        const existing = state.venues.find(
          (v) =>
            v.slug === targetSlug ||
            v.name.trim().toLowerCase() === targetLower,
        )
        if (existing) {
          const pin = /^\d{4}$/.test(existing.hostPin || '') ? existing.hostPin : generateCleanHostPin()
          result = await approveSignup(signup.id, false, {
            venueSlug: existing.slug,
            hostPin: pin,
            createdVenue: false,
          })
        } else {
          const pin = generateCleanHostPin()
          const created = await addVenue({
            name: signup.restaurantName,
            address: signup.streetAddress || signup.cityState || 'Green Bay, WI',
            city: signup.cityState || 'Green Bay, WI',
            phone: signup.restaurantPhone || signup.managerPhone || signup.ownerPhone,
            tagline: signup.cuisine || 'Neighborhood dining',
            hoursNote: signup.hours || '',
            tableCount: signup.tableCount || 8,
            hostPin: pin,
          })
          result = await approveSignup(signup.id, false, {
            venueSlug: created.slug,
            hostPin: pin,
            createdVenue: true,
          })
        }
      }
      setSignups(result.signups)
      if (noteOpenId === signup.id) {
        setNoteOpenId('')
        setNoteDraft('')
      }
      const recipientText =
        !signup.managerSameAsOwner &&
        signup.managerEmail &&
        signup.managerEmail.toLowerCase() !== signup.ownerEmail.toLowerCase()
          ? `${signup.ownerEmail} and ${signup.managerEmail}`
          : signup.ownerEmail
      setFeedbackById((prev) => ({
        ...prev,
        [signup.id]: {
          kind: 'approved',
          mailed: result.mailed,
          message: result.mailed
            ? `Live now! Welcome email with Host PIN sent to ${recipientText}.`
            : php
              ? `Live now! The server could not send email automatically — click "Copy Welcome Message" below to send it directly.`
              : `Live now in this browser preview! Click "Copy Welcome Message" below to share their link and Host PIN.`,
        },
      }))
    } catch (error) {
      setFeedbackById((prev) => ({
        ...prev,
        [signup.id]: {
          kind: 'error',
          message: error instanceof Error ? error.message : 'Could not approve signup',
        },
      }))
    } finally {
      setBusyId('')
    }
  }

  const handleSendChangesNote = async (signup: RestaurantSignup) => {
    const cleanNote = noteDraft.trim()
    if (!cleanNote) {
      setFeedbackById((prev) => ({
        ...prev,
        [signup.id]: {
          kind: 'error',
          message: 'Please type a short note telling the owner what needs updating.',
        },
      }))
      return
    }
    setBusyId(signup.id)
    try {
      const result = await requestSignupChanges(signup.id, cleanNote, php)
      setSignups(result.signups)
      setNoteOpenId('')
      setNoteDraft('')
      const recipientText =
        !signup.managerSameAsOwner &&
        signup.managerEmail &&
        signup.managerEmail.toLowerCase() !== signup.ownerEmail.toLowerCase()
          ? `${signup.ownerEmail} and ${signup.managerEmail}`
          : signup.ownerEmail
      setFeedbackById((prev) => ({
        ...prev,
        [signup.id]: {
          kind: 'changes',
          mailed: result.mailed,
          message: result.mailed
            ? `Note emailed to ${recipientText}.`
            : php
              ? `Note saved, but email could not send automatically — click "Copy Note" below to send it directly.`
              : `Note saved in this browser preview — click "Copy Note" below to send it directly.`,
        },
      }))
    } catch (error) {
      setFeedbackById((prev) => ({
        ...prev,
        [signup.id]: {
          kind: 'error',
          message: error instanceof Error ? error.message : 'Could not send note',
        },
      }))
    } finally {
      setBusyId('')
    }
  }

  const handleStatusChange = async (id: string, status: SignupStatus) => {
    setBusyId(id)
    try {
      setSignups(await updateSignupStatus(id, status, php))
    } catch (error) {
      setFeedbackById((prev) => ({
        ...prev,
        [id]: {
          kind: 'error',
          message: error instanceof Error ? error.message : 'Could not update signup',
        },
      }))
    } finally {
      setBusyId('')
    }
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
        <div className="relative mt-4">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            type={showCode ? 'text' : 'password'}
            autoComplete="off"
            placeholder={php ? 'Owner code' : 'Demo passphrase'}
            className="w-full rounded-2xl border border-slate-200 py-2.5 pr-28 pl-3"
          />
          <button
            type="button"
            onClick={() => setShowCode((visible) => !visible)}
            aria-label={showCode ? 'Hide code' : 'Show code'}
            aria-pressed={showCode}
            className="absolute inset-y-1.5 right-1.5 inline-flex items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            {showCode ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
            <span>{showCode ? 'Hide code' : 'Show code'}</span>
          </button>
        </div>
        {demoNeedsSetup ? (
          <input
            value={confirmCode}
            onChange={(e) => setConfirmCode(e.target.value)}
            type={showCode ? 'text' : 'password'}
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
              Review new restaurant requests, flip them live in one click, or send back a quick note.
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Incoming Signups</h2>
            <p className="text-xs text-slate-500">
              Approve &amp; Go Live creates the listing and emails their Host PIN automatically.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['active', `All Active (${counts.active})`],
                ['new', `Pending (${counts.pending})`],
                ['needs_changes', `Needs Changes (${counts.needsChanges})`],
                ['approved', `Live (${counts.approved})`],
                ['archived', `Archived (${counts.archived})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  filter === key
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {loadError ? <p className="mt-2 text-sm font-semibold text-rose-600">{loadError}</p> : null}
        {visibleSignups.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            {filter === 'archived'
              ? 'No archived signups.'
              : filter === 'new'
                ? 'No pending restaurant signups right now.'
                : filter === 'needs_changes'
                  ? 'No signups waiting on changes.'
                  : filter === 'approved'
                    ? 'No approved signups yet.'
                    : 'No incoming restaurant signups yet.'}
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {visibleSignups.map((signup) => {
              const badge = statusBadgeMeta(signup.status)
              const feedback = feedbackById[signup.id]
              const isBusy = busyId === signup.id
              const isNoteOpen = noteOpenId === signup.id
              const matchedVenue = signup.venueSlug
                ? state.venues.find((v) => v.slug === signup.venueSlug)
                : undefined
              const liveSlug = signup.venueSlug || matchedVenue?.slug || ''
              const livePin = signup.hostPin || matchedVenue?.hostPin || ''

              return (
                <article key={signup.id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold">{signup.restaurantName}</h3>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm text-slate-500">
                        {signup.cityState}
                        {signup.tableCount ? ` · about ${signup.tableCount} tables/seats` : ''}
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

                  {signup.status === 'approved' && liveSlug ? (
                    <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-950">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold text-emerald-900">
                          {feedback?.kind === 'approved' ? feedback.message : 'Restaurant page is live!'}
                        </p>
                        {livePin ? (
                          <span className="inline-flex rounded-full bg-emerald-800 px-3 py-1 text-xs font-bold tracking-wider text-white">
                            Host PIN: {livePin}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold">
                        <Link to={`/venue/${liveSlug}`} className="text-[#003EF7] underline">
                          Open Live Page (/venue/{liveSlug})
                        </Link>
                        <Link to={`/host/${liveSlug}`} className="text-[#003EF7] underline">
                          Open Host Dashboard (/host/{liveSlug})
                        </Link>
                        {signup.approvedAt ? (
                          <span className="text-emerald-800/75">
                            Approved {new Date(signup.approvedAt).toLocaleString()}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void copyText(
                              `welcome-${signup.id}`,
                              buildWelcomeMessage(signup, liveSlug, livePin || '----', window.location.origin),
                            )
                          }
                          className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-900 shadow-xs ring-1 ring-emerald-300 hover:bg-emerald-100"
                        >
                          {copied === `welcome-${signup.id}` ? 'Copied Welcome Message!' : 'Copy Welcome Message'}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {signup.status === 'needs_changes' && signup.reviewNote ? (
                    <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold tracking-[0.12em] text-amber-900 uppercase">
                          Last note sent to restaurant
                        </p>
                        {signup.reviewedAt ? (
                          <span className="text-xs text-amber-800/80">
                            {new Date(signup.reviewedAt).toLocaleString()}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm">{signup.reviewNote}</p>
                      {feedback?.kind === 'changes' ? (
                        <p className="mt-1.5 text-xs font-semibold text-amber-900">{feedback.message}</p>
                      ) : null}
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void copyText(
                              `note-${signup.id}`,
                              buildChangesMessage(signup, signup.reviewNote || '', window.location.origin),
                            )
                          }
                          className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-amber-900 shadow-xs ring-1 ring-amber-300 hover:bg-amber-100"
                        >
                          {copied === `note-${signup.id}` ? 'Copied Note!' : 'Copy Note'}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {feedback?.kind === 'error' ? (
                    <p className="mt-2 text-sm font-semibold text-rose-600">{feedback.message}</p>
                  ) : null}

                  {isNoteOpen ? (
                    <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50/70 p-3.5">
                      <label className="block text-sm font-bold text-amber-950">
                        Short note back to {signup.ownerName || signup.restaurantName}
                        <textarea
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          rows={3}
                          placeholder="e.g. Please send your Friday hours and 3 dish photos..."
                          className="mt-1.5 w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm font-normal text-slate-900"
                        />
                      </label>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSendChangesNote(signup)}
                          className="rounded-full bg-amber-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                        >
                          {isBusy ? 'Sending...' : 'Send Note'}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setNoteOpenId('')
                            setNoteDraft('')
                          }}
                          className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {signup.status !== 'archived' ? (
                      <>
                        {signup.status !== 'approved' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleApproveAndGoLive(signup)}
                            className="rounded-full bg-[#006400] px-4 py-2 text-sm font-bold text-white hover:bg-[#005000] disabled:opacity-50"
                          >
                            {isBusy ? 'Approving...' : 'Approve & Go Live'}
                          </button>
                        ) : null}
                        {signup.status !== 'approved' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setNoteOpenId(signup.id)
                              setNoteDraft(signup.reviewNote || '')
                            }}
                            className="rounded-full border border-amber-400 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                          >
                            {signup.status === 'needs_changes' ? 'Send Another Note' : 'Send Back with Notes'}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(signup.id, 'archived')}
                          className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                        >
                          Archive
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleStatusChange(signup.id, 'new')}
                        className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        Unarchive
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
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
        {copied ? <p className="mt-2 text-sm font-semibold text-[#006400]">Copied!</p> : null}
        {pinNotice ? <p className="mt-2 text-sm font-semibold text-[#006400]">{pinNotice}</p> : null}
        {pinError ? <p className="mt-2 text-sm font-semibold text-rose-600">{pinError}</p> : null}
        <div className="mt-3 space-y-3">
          {state.venues.map((venue) => (
            <article key={venue.id} className="rounded-2xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold">{venue.name}</h3>
                  <p className="text-sm text-slate-500">{venue.address}</p>
                  <p className="mt-1 text-xs font-semibold text-slate-600">
                    {venue.pinSet || venue.hostPin ? 'Host PIN set' : 'No host PIN set yet'}
                  </p>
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
                {editingPinVenue === venue.id ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={pinDraft}
                      onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      type={showPinDraft ? 'text' : 'password'}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="4-digit PIN"
                      aria-label={`New 4-digit host PIN for ${venue.name}`}
                      className="w-28 rounded-full border border-slate-300 px-3 py-1 text-xs tracking-[0.25em]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPinDraft((visible) => !visible)}
                      aria-label={showPinDraft ? 'Hide PIN' : 'Show PIN'}
                      aria-pressed={showPinDraft}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      {showPinDraft ? <EyeOff size={13} aria-hidden="true" /> : <Eye size={13} aria-hidden="true" />}
                      <span>{showPinDraft ? 'Hide PIN' : 'Show PIN'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPinError('')
                        setPinNotice('')
                        if (!/^\d{4}$/.test(pinDraft)) {
                          setPinError('Enter a 4-digit host PIN.')
                          return
                        }
                        void setVenuePin(venue.id, pinDraft)
                          .then(() => {
                            setPinNotice(`Host PIN saved for ${venue.name}.`)
                            setEditingPinVenue('')
                            setPinDraft('')
                            setShowPinDraft(false)
                          })
                          .catch((error: unknown) => {
                            setPinError(error instanceof Error ? error.message : 'Could not update host PIN')
                          })
                      }}
                      className="rounded-full bg-[#003EF7] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Save PIN
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPinVenue('')
                        setPinDraft('')
                        setPinError('')
                      }}
                      className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPinVenue(venue.id)
                      setPinDraft('')
                      setPinError('')
                      setPinNotice('')
                    }}
                    className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#003EF7]"
                  >
                    {venue.pinSet || venue.hostPin ? 'Reset PIN' : 'Set PIN'}
                  </button>
                )}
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
