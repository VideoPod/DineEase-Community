import { LegacyVenueRedirect } from './LegacyVenueRedirect'
import { CalendarDays, ClipboardList, House, UtensilsCrossed } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { applyEasyRead, readEasyRead } from '../lib/easyRead'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-semibold ${
    isActive ? 'text-[#003EF7]' : 'text-slate-500'
  }`

export function Layout() {
  const { pathname } = useLocation()
  const [easyRead, setEasyRead] = useState(readEasyRead)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="min-h-dvh bg-[#F8F9FC] text-[#0F172A]">
      <header className="app-chrome sticky top-0 z-30 border-b border-slate-800 bg-[#0F172A] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <NavLink to="/" className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#003EF7] text-lg font-extrabold">D</span>
            <span className="min-w-0">
              <span className="block text-base font-bold tracking-tight">DineEase</span>
              <span className="hidden text-[11px] text-slate-300 sm:block">Simple Online Reservations & Live Waitlist</span>
            </span>
          </NavLink>
          <div className="flex shrink-0 items-center gap-2">
            <NavLink
              to="/walk-away"
              className="hidden rounded-full border border-white/15 bg-transparent px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-200 hover:border-[#FFB612] hover:text-white md:inline-flex"
            >
              Walk Away Anytime
            </NavLink>
            <button
              type="button"
              aria-pressed={easyRead}
              aria-label={easyRead ? 'Easy Read on, larger text and high contrast' : 'Easy Read, larger text and high contrast'}
              onClick={() => {
                const next = !easyRead
                setEasyRead(next)
                applyEasyRead(next)
              }}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFB612] ${
                easyRead ? 'border-[#FFB612] bg-[#FFB612] text-[#0F172A]' : 'border-white/30 bg-[#1E293B] text-white'
              }`}
            >
              Easy Read
            </button>
            <NavLink
              to="/host"
              className="rounded-full border border-white/15 bg-[#1E293B] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white"
            >
              Host Dashboard
            </NavLink>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 pb-36">
        <><LegacyVenueRedirect /><Outlet /></>
      </main>

      <footer className="app-chrome no-print mx-auto max-w-6xl space-y-2 px-4 pb-36 text-center text-xs text-slate-500">
        <p>
          Waiting for your table?{' '}
          <a
            href="https://knowthyselfgame.com/"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[#003EF7]"
          >
            Play The Socrates Challenge!
          </a>
          {' · '}
          <a
            href="https://discord.gg/S2f7k3ZvG8"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[#003EF7]"
          >
            Show Discord
          </a>
        </p>
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <NavLink to="/walk-away" className="font-semibold text-[#003EF7] hover:underline">
            Walk Away Anytime Guarantee
          </NavLink>
          <span>·</span>
          <a
            href="/DineEase-Host-Stand-Cheat-Sheet.pdf"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[#003EF7] hover:underline"
          >
            Host Stand Cheat Sheet (PDF)
          </a>
          <span>·</span>
          <NavLink to="/signup" className="font-semibold text-[#003EF7] hover:underline">
            Add Your Restaurant
          </NavLink>
          <span>·</span>
          <NavLink to="/admin" className="font-semibold text-[#003EF7] hover:underline">
            Owner Admin
          </NavLink>
          <span>·</span>
          <NavLink to="/privacy" className="font-semibold text-[#003EF7] hover:underline">
            Privacy Policy
          </NavLink>
          <span>·</span>
          <NavLink to="/kit" className="font-semibold text-[#003EF7] hover:underline">
            Owner Kit
          </NavLink>
          <span>·</span>
          <NavLink to="/terms" className="font-semibold text-[#003EF7] hover:underline">
            Terms of Service
          </NavLink>
        </p>
        <p>
          DineEase is powered by{' '}
          <a href="https://realwis.com/" target="_blank" rel="noreferrer" className="font-semibold text-slate-700 hover:underline">
            Real Wisconsin Website Design
          </a>{' '}
          · Veteran-Owned &amp; Woman-Owned · Green Bay, WI · (920) 785-1219
        </p>
        <p className="text-[11px] text-slate-400">
          DineEase is not affiliated with the Green Bay Packers or the NFL.
        </p>
      </footer>

      <nav className="app-chrome no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur safe-bottom">
        <div className="mx-auto flex max-w-6xl">
          <NavLink to="/" className={linkClass} end>
            <House size={18} />
            Discover
          </NavLink>
          <NavLink to="/manage" className={linkClass}>
            <CalendarDays size={18} />
            Bookings
          </NavLink>
          <NavLink to="/wait" className={linkClass}>
            <ClipboardList size={18} />
            Waitlist
          </NavLink>
          <NavLink to="/host" className={linkClass}>
            <UtensilsCrossed size={18} />
            Host
          </NavLink>
        </div>
      </nav>
    </div>
  )
}
