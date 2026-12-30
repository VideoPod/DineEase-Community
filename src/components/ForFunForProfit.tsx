import {
  ArrowRight,
  CheckCircle2,
  FileDown,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'

export function ForFunForProfit() {
  return (
    <section aria-labelledby="fun-and-profit-heading" className="space-y-5 pt-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-[#003EF7] uppercase">
            Built for Wisconsin Dining Rooms
          </p>
          <h2 id="fun-and-profit-heading" className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
            For Fun &amp; For Profit
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
            Hospitality runs on two things: protecting thin margins behind the scenes, and giving every table a reason to
            smile and come back next week.
          </p>
        </div>
        <Link
          to="/walk-away"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-[#003EF7] hover:underline"
        >
          <ShieldCheck size={16} />
          Walk Away Anytime Guarantee →
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* FOR PROFIT */}
        <article className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div>
            <div className="h-1.5 w-full bg-[#003EF7]" />
            <div className="p-6">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-[#003EF7]">
                  <TrendingUp size={22} />
                </span>
                <div>
                  <p className="text-xs font-bold tracking-[0.16em] text-[#003EF7] uppercase">For Profit · The Business Side</p>
                  <h3 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
                    Built for thin-margin food service
                  </h3>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                Keep your reservation book, live waitlist, and menu modern without handing a slice of every table to big
                booking software.
              </p>

              <ul className="mt-4 space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#003EF7]" />
                  <span>
                    <strong className="text-[#0F172A]">Easy-to-read mobile menus that sell dishes:</strong> Replace hard-to-read
                    PDFs with mobile HTML menus, hover/tap dish photos, dietary tags, and one-tap Easy Read mode.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#003EF7]" />
                  <span>
                    <strong className="text-[#0F172A]">$0 reservations &amp; live waitlist:</strong> Track bookings,
                    walk-ins, and one-tap guest texts from any tablet or phone — zero per-cover fees or contracts.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#003EF7]" />
                  <span>
                    <strong className="text-[#0F172A]">30-second host training:</strong> Includes a printable 1-page Host
                    Stand Cheat Sheet and ready-to-print QR signs.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-100 bg-[#F8F9FC] px-6 py-4">
            <Link
              to="/signup"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#003EF7] hover:underline"
            >
              Get DineEase Free for Your Restaurant
              <ArrowRight size={15} />
            </Link>
          </div>
        </article>

        {/* FOR FUN */}
        <article className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800 bg-[#0F172A] text-white shadow-md">
          <div>
            <div className="h-1.5 w-full bg-[#FFB612]" />
            <div className="p-6">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFB612]/15 text-[#FFB612]">
                  <Sparkles size={22} />
                </span>
                <div>
                  <p className="text-xs font-bold tracking-[0.16em] text-[#FFB612] uppercase">For Fun · The Guest Side</p>
                  <h3 className="text-xl font-extrabold tracking-tight text-white">
                    Turn the wait for food into great conversation
                  </h3>
                </div>
              </div>

              <blockquote className="mt-4 rounded-2xl border-l-4 border-[#FFB612] bg-[#1E293B] px-4 py-3 text-sm italic text-amber-100">
                “A good meal feeds the stomach; a good question feeds the table.”
                <span className="mt-1 block text-xs font-semibold not-italic text-slate-300">
                  — Powered by The Socrates Challenge
                </span>
              </blockquote>

              <ul className="mt-4 space-y-3 text-sm text-slate-200">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#FFB612]" />
                  <span>
                    <strong className="text-white">Compliments of the house:</strong> Couples, friends, and families scan
                    a table card to play a free 3-, 10-, or 20-question round right on their phone — no app or login.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#FFB612]" />
                  <span>
                    <strong className="text-white">Happier tables during busy rushes:</strong> Engaged guests don&apos;t
                    watch the clock while the Friday fish fry kitchen catches up.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#FFB612]" />
                  <span>
                    <strong className="text-white">The spot they talk about:</strong> Diners remember the laughs they
                    shared at your table and bring friends back next time.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-800 bg-[#1E293B]/60 px-6 py-4">
            <a
              href="https://knowthyselfgame.com/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#FFB612] hover:underline"
            >
              Preview The Socrates Challenge at knowthyselfgame.com
              <ArrowRight size={15} />
            </a>
          </div>
        </article>
      </div>

      {/* Bottom Trust & Resource Strip */}
      <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-[#006400]">
            <ShieldCheck size={20} />
          </span>
          <div>
            <p className="text-sm font-extrabold text-[#0F172A]">Zero contracts. Zero lock-in. Walk away anytime.</p>
            <p className="text-xs text-slate-600">
              Owned and supported locally in Green Bay by Jim Murphy · Real Wisconsin Website Design · (920) 785-1219
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/walk-away"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8F9FC] px-4 py-2 text-xs font-bold text-[#0F172A] hover:border-[#003EF7] hover:text-[#003EF7]"
          >
            Read Guarantee
          </Link>
          <a
            href="/DineEase-Host-Stand-Cheat-Sheet.pdf"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E293B]"
          >
            <FileDown size={14} />
            Host Cheat Sheet (PDF)
          </a>
        </div>
      </div>
    </section>
  )
}
