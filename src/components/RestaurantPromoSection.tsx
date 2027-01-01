import { Link } from 'react-router-dom'
import { BUNNY_VIDEOS, BunnyVideo } from './BunnyVideo'

type Props = {
  ctaMode: 'link' | 'scroll'
  scrollTargetId?: string
}

export function RestaurantPromoSection({ ctaMode, scrollTargetId = 'signup-form' }: Props) {
  const handleScroll = () => {
    const el = document.getElementById(scrollTargetId)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const firstInput = el.querySelector<HTMLInputElement>('input:not([type="hidden"])')
    if (firstInput) {
      window.setTimeout(() => firstInput.focus({ preventScroll: true }), 450)
    }
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#003EF7] uppercase">
          60-second overview · Free for restaurants
        </p>
        <span className="rounded-full bg-[#FFB612]/20 px-2.5 py-0.5 text-xs font-bold text-[#0F172A]">
          No monthly fees
        </span>
      </div>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A]">
        See DineEase in 60 seconds
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
        Online reservations, a live waitlist, and mobile photo menus — plus The Socrates Challenge to entertain waiting
        guests right at their table.
      </p>

      {ctaMode === 'link' ? (
        <div className="mt-6 mb-6 grid items-start gap-8 lg:grid-cols-2">
          <div className="min-w-0">
            <h3 className="mb-4 text-xl font-extrabold tracking-tight text-[#0F172A]">Our 60-second overview</h3>
            <BunnyVideo
              guid={BUNNY_VIDEOS.restaurants.guid}
              title={BUNNY_VIDEOS.restaurants.title}
              musicCredit={BUNNY_VIDEOS.restaurants.musicCredit}
              theme="light"
              
            />
          </div>
          <div className="min-w-0">
            <h3 className="mb-4 text-xl font-extrabold tracking-tight text-[#0F172A]">See How It Works in 50 Seconds</h3>
            <BunnyVideo
              guid={BUNNY_VIDEOS.howItWorks.guid}
              title={BUNNY_VIDEOS.howItWorks.title}
              musicCredit={BUNNY_VIDEOS.howItWorks.musicCredit}
              theme="light"
            />
          </div>
        </div>
      ) : (
        <BunnyVideo
        guid={BUNNY_VIDEOS.restaurants.guid}
        title={BUNNY_VIDEOS.restaurants.title}
        musicCredit={BUNNY_VIDEOS.restaurants.musicCredit}
        theme="light"
        className="mt-4"
      />
      )}

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        {ctaMode === 'link' ? (
          <Link
            to="/signup"
            className="inline-flex w-full items-center justify-center rounded-2xl bg-[#003EF7] px-5 py-3 text-center text-sm font-bold text-white shadow-sm transition hover:bg-[#0029B8] sm:w-auto"
          >
            Request free DineEase
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleScroll}
            className="inline-flex w-full items-center justify-center rounded-2xl bg-[#003EF7] px-5 py-3 text-center text-sm font-bold text-white shadow-sm transition hover:bg-[#0029B8] sm:w-auto"
          >
            Request free DineEase
          </button>
        )}
        <p className="text-xs text-slate-500">No credit card · No contract · Walk away anytime</p>
      </div>
      {ctaMode === 'link' ? (
        <p className="mt-3 border-t border-slate-100 pt-3 text-sm text-slate-600">
          <Link to="/kit" className="font-semibold text-[#003EF7] hover:underline">
            New: free printable flyers in the Owner Kit →
          </Link>
        </p>
      ) : null}
    </section>
  )
}
