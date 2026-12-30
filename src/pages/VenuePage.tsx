import { DemoVenueLabel } from '../components/DemoVenue'
import { Clock3, MapPin, Phone } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { VenueBadges } from '../components/Badges'
import { FeaturedMenu } from '../components/FeaturedMenu'
import { SocratesCard } from '../components/SocratesCard'
import { formatTime, weekdayName } from '../lib/dates'
import { hoursLabel, isOpenNow, venueWaitEstimate } from '../lib/slots'
import { useStore } from '../lib/store'

export function VenuePage() {
  const { slug } = useParams()
  const { venueBySlug, state } = useStore()
  const venue = slug ? venueBySlug(slug) : undefined

  if (!venue) {
    return <p className="rounded-2xl bg-white p-6">Venue not found.</p>
  }

  const wait = venueWaitEstimate(venue, state.waitlist)

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <VenueBadges venue={venue} />
        <h1 className="mt-3 text-3xl font-extrabold">{venue.name}</h1>
        <DemoVenueLabel venue={venue} />
        <p className="mt-2 text-slate-600">{venue.description}</p>
        <div className="mt-4 space-y-1 text-sm text-slate-500">
          <p className="flex items-center gap-2">
            <MapPin size={14} /> {venue.address}
          </p>
          {venue.phone ? (
            <p className="flex items-center gap-2">
              <Phone size={14} /> {venue.phone}
            </p>
          ) : null}
          <p className="flex items-center gap-2">
            <Clock3 size={14} /> {isOpenNow(venue) ? 'Open now' : 'Currently closed'} · {hoursLabel(venue)}
          </p>
        </div>
        <div className="mt-4 rounded-2xl bg-[#F8F9FC] px-4 py-3 text-sm">
          Live wait estimate:{' '}
          <strong>{wait ? `about ${wait} minutes` : 'little to no wait'}</strong>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to={`/venue/${venue.slug}/book`}
            className="rounded-full bg-[#003EF7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0029B8]"
          >
            Book a table
          </Link>
          <Link
            to={`/venue/${venue.slug}/waitlist`}
            className="rounded-full bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white"
          >
            Join live waitlist
          </Link>
        </div>
      </section>

      <FeaturedMenu items={venue.featuredMenu ?? []} />

      <SocratesCard venueSlug={venue.slug} venueName={venue.name} variant="venue" collapsible defaultVideoOpen />

      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold">Hours</h2>
        {venue.hoursNote ? <p className="mt-2 text-sm text-slate-600">{venue.hoursNote}</p> : null}
        <ul className="mt-3 divide-y divide-slate-100 text-sm">
          {venue.hours.map((h) => (
            <li key={h.day} className="flex justify-between py-2">
              <span>{weekdayName(h.day)}</span>
              <span className="text-slate-600">{h.closed ? 'Closed' : `${formatTime(h.open)} – ${formatTime(h.close)}`}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold">Menu</h2>
        <p className="text-xs text-slate-500">Food allergies? Please ask your server — tags are a guide only.</p>
        {venue.menu.map((category) => (
          <div key={category.id} className="rounded-3xl bg-white p-5 shadow-sm">
            <h3 className="font-bold text-[#003EF7]">{category.name}</h3>
            <ul className="mt-3 space-y-3">
              {category.items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold">
                      {item.name}
                      {item.featured ? (
                        <span className="ml-2 rounded-full bg-[#FFB612]/30 px-2 py-0.5 text-[10px] font-bold uppercase">
                          Favorite
                        </span>
                      ) : null}
                    </p>
                    <p className="text-sm text-slate-500">{item.description}</p>
                  </div>
                  <p className="shrink-0 font-semibold">${item.price.toFixed(2)}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  )
}
