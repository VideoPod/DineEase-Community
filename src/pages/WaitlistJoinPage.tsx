import { DemoBookingNote } from '../components/DemoVenue'
import { GuestPrivacyNote } from '../components/GuestPrivacyNote'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { HoneypotField } from '../components/HoneypotField'
import { SocratesCard } from '../components/SocratesCard'
import { estimateWaitMinutes } from '../lib/slots'
import { useStore } from '../lib/store'

const TAGS = ['Friday Fish Fry', 'Game Day Package', 'Window Seat']

export function WaitlistJoinPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { venueBySlug, state, joinWaitlist } = useStore()
  const venue = slug ? venueBySlug(slug) : undefined
  const [guestName, setGuestName] = useState('')
  const [partySize, setPartySize] = useState(2)
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [website, setWebsite] = useState('')
  const [error, setError] = useState('')

  if (!venue) return <p className="rounded-2xl bg-white p-6">Venue not found.</p>

  const wait = estimateWaitMinutes(venue, state.waitlist, partySize)

  const toggle = (tag: string) => {
    setTags((current) => (current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]))
  }

  const submit = async () => {
    if (!guestName.trim()) {
      setError('Please add a name so the host can call your party.')
      return
    }
    try {
      const entry = await joinWaitlist({
        venueId: venue.id,
        guestName: guestName.trim(),
        partySize,
        phone,
        email,
        tags,
        website,
      })
      navigate(`/wait/${entry.id}`)
    } catch {
      setError('Could not join the waitlist. Please try again.')
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link to={`/venue/${venue.slug}`} className="text-sm font-semibold text-[#003EF7]">
        ← {venue.name}
      </Link>
      <section className="relative rounded-3xl bg-white p-5 shadow-sm">
        <HoneypotField value={website} onChange={setWebsite} />
        <p className="text-xs font-semibold tracking-[0.18em] text-[#003EF7] uppercase">10-second walk-in</p>
        <h1 className="mt-2 text-2xl font-extrabold">Join the live waitlist</h1>
        <p className="mt-1 text-sm text-slate-500">Estimated wait right now: about {wait} minutes.</p>
        <DemoBookingNote venue={venue} />

        <label className="mt-4 block text-sm font-semibold">
          Name
          <input
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2.5"
          />
        </label>
        <label className="mt-4 block text-sm font-semibold">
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
        <p className="mt-4 text-sm font-semibold">Tags</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => toggle(tag)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                tags.includes(tag) ? 'bg-[#0F172A] text-white' : 'bg-slate-100'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
        {error ? <p className="mt-3 text-sm font-semibold text-rose-600">{error}</p> : null}
        <GuestPrivacyNote />
        <button
          type="button"
          onClick={() => void submit()}
          className="mt-4 w-full rounded-2xl bg-[#003EF7] py-3 text-sm font-bold text-white hover:bg-[#0029B8]"
        >
          Join waitlist
        </button>
      </section>
      <SocratesCard venueSlug={venue.slug} venueName={venue.name} variant="waitlist" collapsible defaultVideoOpen={false} />
    </div>
  )
}
