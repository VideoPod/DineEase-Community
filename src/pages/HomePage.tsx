import { DemoVenueLabel } from '../components/DemoVenue'
import { Clock3, Dice5, MapPin, Search, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { VenueBadges } from '../components/Badges'
import { ForFunForProfit } from '../components/ForFunForProfit'
import { RestaurantPromoSection } from '../components/RestaurantPromoSection'
import { hoursLabel, isOpenNow, venueWaitEstimate } from '../lib/slots'
import { useStore } from '../lib/store'

export function HomePage() {
  const { state } = useStore()
  const [query, setQuery] = useState('')

  const venues = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return state.venues
    return state.venues.filter((v) =>
      [
        v.name,
        v.address,
        v.tagline,
        v.description,
        v.packersGameDayMode || v.badges.includes('packers-gameday') ? 'packers game day' : '',
        v.fridayFishFryMode || v.badges.includes('friday-fish-fry') ? 'friday fish fry' : '',
        ...v.menu.flatMap((c) => c.items.map((i) => i.name)),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
  }, [query, state.venues])

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-3xl bg-[#0F172A] px-5 py-7 text-white shadow-lg sm:px-7">
        <p className="text-xs font-semibold tracking-[0.22em] text-[#FFB612] uppercase">Green Bay hospitality</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Book a table or join the live waitlist</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
          Simple online reservations and live waitlists — plus a free table game for your guests while they wait.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <Link
            to="/signup"
            className="inline-flex rounded-full bg-[#FFB612] px-4 py-2 text-sm font-bold text-[#0F172A] hover:bg-amber-400"
          >
            Get DineEase Free for Your Restaurant
          </Link>
          <Link
            to="/walk-away"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#1E293B] px-4 py-2 text-sm font-semibold text-white hover:border-[#FFB612]"
          >
            <ShieldCheck size={15} className="text-[#FFB612]" />
            Walk Away Anytime Guarantee
          </Link>
          <a
            href="https://knowthyselfgame.com/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#1E293B] px-4 py-2 text-sm font-semibold text-white hover:border-[#FFB612]"
          >
            <Dice5 size={15} className="text-[#FFB612]" />
            Play the Free Table Game
          </a>
        </div>
        <label className="mt-5 flex items-center gap-2 rounded-2xl bg-white px-3 py-3 text-slate-700">
          <Search size={18} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search venues or dishes"
            className="w-full bg-transparent text-sm outline-none"
          />
        </label>
      </section>

      <RestaurantPromoSection ctaMode="link" />

      {venues.length === 0 ? (
        <p className="rounded-3xl bg-white p-6 text-sm text-slate-500 shadow-sm">No venues match that search.</p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {venues.map((venue) => {
          const wait = venueWaitEstimate(venue, state.waitlist)
          const open = isOpenNow(venue)
          return (
            <article key={venue.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">{venue.name}</h2>
                  <DemoVenueLabel venue={venue} />
                  <p className="mt-1 text-sm text-slate-600">{venue.tagline}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                    open ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {open ? 'Open now' : 'Closed'}
                </span>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-sm text-slate-500">
                <MapPin size={14} />
                {venue.address}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                <Clock3 size={14} />
                {hoursLabel(venue)} · Live wait {wait ? `~${wait} min` : 'walk right in'}
              </p>
              <div className="mt-3">
                <VenueBadges venue={venue} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to={`/venue/${venue.slug}`}
                  className="rounded-full bg-[#003EF7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0029B8]"
                >
                  View venue
                </Link>
                <Link
                  to={`/venue/${venue.slug}/book`}
                  className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold"
                >
                  Book a table
                </Link>
                <Link
                  to={`/venue/${venue.slug}/waitlist`}
                  className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold"
                >
                  Join waitlist
                </Link>
              </div>
            </article>
          )
        })}
      </div>

      <ForFunForProfit />
    </div>
  )
}
