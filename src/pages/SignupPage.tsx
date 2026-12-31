import { useState } from 'react'
import { Link } from 'react-router-dom'
import { HoneypotField } from '../components/HoneypotField'
import { RestaurantPromoSection } from '../components/RestaurantPromoSection'
import { normalizeWebsiteUrl, submitSignup } from '../lib/signups'
import { useStore } from '../lib/store'

export function SignupPage() {
  const { mode } = useStore()
  const [restaurantName, setRestaurantName] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [ownerPhone, setOwnerPhone] = useState('')
  const [ownerEmail, setOwnerEmail] = useState('')
  const [sameAsOwner, setSameAsOwner] = useState(false)
  const [managerName, setManagerName] = useState('')
  const [managerPhone, setManagerPhone] = useState('')
  const [managerEmail, setManagerEmail] = useState('')
  const [cityState, setCityState] = useState('')
  const [tableCount, setTableCount] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [allowSiteImport, setAllowSiteImport] = useState(false)
  const [showBlanks, setShowBlanks] = useState(false)
  const [streetAddress, setStreetAddress] = useState('')
  const [restaurantPhone, setRestaurantPhone] = useState('')
  const [hours, setHours] = useState('')
  const [cuisine, setCuisine] = useState('')
  const [notes, setNotes] = useState('')
  const [website, setWebsite] = useState('')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    setError('')
    if (!restaurantName.trim() || !ownerName.trim() || !ownerPhone.trim() || !ownerEmail.trim()) {
      setError('Restaurant name, owner name, owner phone, and owner email are required.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail.trim())) {
      setError('Enter a valid owner email.')
      return
    }
    if (!sameAsOwner && (!managerName.trim() || !managerPhone.trim() || !managerEmail.trim())) {
      setError('Add the project manager contact, or check Same as Business Owner.')
      return
    }
    if (!sameAsOwner && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(managerEmail.trim())) {
      setError('Enter a valid project manager email.')
      return
    }
    let normalizedUrl = ''
    try {
      normalizedUrl = normalizeWebsiteUrl(websiteUrl)
    } catch {
      setError('Enter a website or Facebook URL that starts with http:// or https://.')
      return
    }
    setSaving(true)
    try {
      await submitSignup(
        {
          restaurantName,
          ownerName,
          ownerPhone,
          ownerEmail,
          managerName,
          managerPhone,
          managerEmail,
          managerSameAsOwner: sameAsOwner,
          cityState,
          tableCount,
          websiteUrl: normalizedUrl,
          allowSiteImport: Boolean(normalizedUrl) && allowSiteImport,
          streetAddress,
          restaurantPhone,
          hours,
          cuisine,
          notes,
          website,
        },
        mode === 'php',
      )
      setSaved(true)
    } catch {
      setError('Could not send that signup. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (saved) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold tracking-[0.18em] text-[#003EF7] uppercase">Thank you</p>
        <h1 className="mt-2 text-2xl font-extrabold">We received your DineEase request</h1>
        <p className="mt-2 text-sm text-slate-600">
          Jim will follow up with the business owner and project manager contacts you shared.
        </p>
        <Link to="/" className="mt-4 inline-block text-sm font-semibold text-[#003EF7]">
          Back to venues
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link to="/" className="text-sm font-semibold text-[#003EF7]">
        ← Discover
      </Link>
      <RestaurantPromoSection ctaMode="scroll" scrollTargetId="signup-form" />
      <section id="signup-form" className="relative scroll-mt-6 rounded-3xl bg-white p-5 shadow-sm">
        <HoneypotField value={website} onChange={setWebsite} />
        <p className="text-xs font-semibold tracking-[0.18em] text-[#003EF7] uppercase">Free for restaurants</p>
        <h1 className="mt-2 text-2xl font-extrabold">Get DineEase Free for Your Restaurant</h1>
        <p className="mt-2 text-sm font-medium text-slate-700">
          DineEase is free in exchange for featuring The Socrates Challenge table game for your waiting guests.
        </p>
        <p className="mt-2 text-sm text-slate-500">
          Tell us who owns the restaurant and who will run DineEase day to day. No monthly fee, no credit card, and no
          contract.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl border border-slate-200 bg-[#F8F9FC] px-3.5 py-2.5 text-xs">
          <Link to="/walk-away" className="font-bold text-[#003EF7] hover:underline">
            Read our Walk Away Anytime Guarantee →
          </Link>
          <a
            href="/DineEase-Host-Stand-Cheat-Sheet.pdf"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-slate-700 hover:text-[#003EF7] hover:underline"
          >
            Download 1-Page Host Cheat Sheet (PDF)
          </a>
        </div>

        <label className="mt-4 block text-sm font-semibold">
          Restaurant name
          <input value={restaurantName} onChange={(e) => setRestaurantName(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5" />
        </label>

        <div className="mt-5 rounded-2xl bg-[#F8F9FC] p-4">
          <h2 className="font-bold">Business owner</h2>
          <label className="mt-3 block text-sm font-semibold">
            Owner name
            <input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5" />
          </label>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <label className="block text-sm font-semibold">
              Owner phone
              <input value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5" />
            </label>
            <label className="block text-sm font-semibold">
              Owner email
              <input value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5" />
            </label>
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-[#F8F9FC] p-4">
          <h2 className="font-bold">Project manager / point of contact</h2>
          <label className="mt-3 flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={sameAsOwner} onChange={(e) => setSameAsOwner(e.target.checked)} />
            Same as Business Owner
          </label>
          {sameAsOwner ? (
            <p className="mt-2 text-sm text-slate-500">We’ll use the owner’s name, phone, and email for setup.</p>
          ) : (
            <>
              <label className="mt-3 block text-sm font-semibold">
                Project manager name
                <input value={managerName} onChange={(e) => setManagerName(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5" />
              </label>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Project manager phone
                  <input value={managerPhone} onChange={(e) => setManagerPhone(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5" />
                </label>
                <label className="block text-sm font-semibold">
                  Project manager email
                  <input value={managerEmail} onChange={(e) => setManagerEmail(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5" />
                </label>
              </div>
            </>
          )}
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="block text-sm font-semibold">
            City & State
            <input
              value={cityState}
              onChange={(e) => setCityState(e.target.value)}
              placeholder="Green Bay, WI"
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5"
            />
          </label>
          <label className="block text-sm font-semibold">
            Approximate tables / seats
            <input value={tableCount} onChange={(e) => setTableCount(e.target.value.replace(/\D/g, ''))} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5" />
          </label>
        </div>

        <div className="mt-4 rounded-2xl bg-[#F8F9FC] p-4">
          <label className="block text-sm font-semibold">
            Website or Facebook Page URL
            <input
              value={websiteUrl}
              onChange={(e) => {
                const next = e.target.value
                setWebsiteUrl(next)
                if (next.trim() && !websiteUrl.trim()) setAllowSiteImport(true)
                if (!next.trim()) setAllowSiteImport(false)
              }}
              placeholder="myrestaurant.com"
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal"
            />
          </label>
          <label className="mt-3 flex items-start gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              className="mt-1"
              checked={allowSiteImport}
              onChange={(e) => setAllowSiteImport(e.target.checked)}
            />
            <span>Yes, you have permission to pull our public address, phone, and hours from our website or Facebook page to set up our free DineEase listing.</span>
          </label>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 p-4">
          <button
            type="button"
            onClick={() => setShowBlanks((value) => !value)}
            className="text-left text-sm font-bold text-[#003EF7]"
          >
            No website? Fill in these quick blanks instead (all optional)
          </button>
          {showBlanks ? (
            <div className="mt-3 space-y-3">
              <label className="block text-sm font-semibold">
                Street Address
                <input value={streetAddress} onChange={(e) => setStreetAddress(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal" />
              </label>
              <label className="block text-sm font-semibold">
                Public Restaurant Phone
                <input value={restaurantPhone} onChange={(e) => setRestaurantPhone(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal" />
              </label>
              <label className="block text-sm font-semibold">
                Typical Hours
                <input
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  placeholder="Tue–Sun 11am–9pm"
                  className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal"
                />
              </label>
              <label className="block text-sm font-semibold">
                Food Style / Vibe
                <input
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value)}
                  placeholder="Supper Club, Burgers & Fish Fry"
                  className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 font-normal"
                />
              </label>
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Street address, public phone, hours, and food style. All optional.</p>
          )}
        </div>

        <label className="mt-4 block text-sm font-semibold">
          Optional notes
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5 text-sm" />
        </label>
        {error ? <p className="mt-3 text-sm font-semibold text-rose-600">{error}</p> : null}
        <p className="mt-4 flex items-start gap-2.5 rounded-2xl border border-blue-100 bg-blue-50 px-3.5 py-3 text-sm leading-relaxed text-slate-600">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 h-4 w-4 shrink-0 text-[#003EF7]">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4" />
            <path d="M12 8h.01" />
          </svg>
          <span>This is just the start — after approval we'll build out your floor plan, menu, photos, and more together, just like our demo restaurants.</span>
        </p>
        <p className="mt-3 px-1 text-sm leading-relaxed text-slate-600">
          Please send or approve only photos you took or have permission to use.
        </p>
        <button
          type="button"
          disabled={saving}
          onClick={() => void submit()}
          className="mt-4 w-full rounded-2xl bg-[#003EF7] py-3 text-sm font-bold text-white hover:bg-[#0029B8] disabled:bg-slate-300"
        >
          {saving ? 'Sending…' : 'Request free DineEase'}
        </button>
      </section>
    </div>
  )
}
