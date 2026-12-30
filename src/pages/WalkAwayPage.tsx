import {
  ArrowRight,
  BadgeDollarSign,
  CheckCircle2,
  FileCheck2,
  FileDown,
  Handshake,
  Mail,
  Phone,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const promises = [
  {
    icon: BadgeDollarSign,
    accent: 'bg-blue-50 text-[#003EF7]',
    title: '$0/month — no credit card on file',
    body: 'No subscription, no per-cover commission, and no introductory teaser rate that jumps six months later. We never even ask for a credit card.',
  },
  {
    icon: FileCheck2,
    accent: 'bg-emerald-50 text-[#006400]',
    title: 'You own every word and photo',
    body: 'Your menu descriptions, dish photography, hours, and venue details belong to your restaurant. Nothing is ever locked up or held hostage.',
  },
  {
    icon: ShieldCheck,
    accent: 'bg-amber-50 text-amber-700',
    title: 'One call or email to walk away',
    body: 'If DineEase ever stops earning its spot at your host stand, call (920) 785-1219 or email murph@realwis.com. We remove your listing promptly and hand back your files.',
  },
  {
    icon: Handshake,
    accent: 'bg-slate-100 text-[#0F172A]',
    title: 'Local Wisconsin neighbors, not a call center',
    body: 'Real Wisconsin Website Design is Veteran-Owned & Woman-Owned right here in Green Bay. When you need a menu update or a hand, you talk directly to Jim.',
  },
]

const exitSteps = [
  {
    step: '1',
    title: 'Send a quick note or call',
    body: 'Email murph@realwis.com or call (920) 785-1219 — no cancellation forms, no retention scripts, no hoops.',
  },
  {
    step: '2',
    title: 'Prompt removal',
    body: 'We take your restaurant listing down right away so guests never see outdated hours or booking links.',
  },
  {
    step: '3',
    title: 'Your files come back to you',
    body: 'Every dish photo and menu write-up we formatted for you is yours to keep and use anywhere you like.',
  },
]

export function WalkAwayPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link to="/" className="text-sm font-semibold text-[#003EF7] hover:underline">
          ← Back to Discover
        </Link>
        <a
          href="/DineEase-Host-Stand-Cheat-Sheet.pdf"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#003EF7] hover:underline"
        >
          <FileDown size={15} />
          1-Page Host Cheat Sheet (PDF)
        </a>
      </div>

      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-[#0F172A] px-6 py-8 text-white shadow-lg sm:px-8 sm:py-10">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-[0.18em] text-[#FFB612] uppercase">
            <ShieldCheck size={14} />
            Our No-Lock-In Promise
          </p>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Walk Away Anytime. Zero Fine Print.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-300">
            Independent Wisconsin restaurants, taverns, and supper clubs work too hard on thin margins to get trapped in
            long software contracts. Try DineEase at your own pace — stay only as long as it genuinely helps your house.
          </p>

          <div className="mt-6 flex flex-wrap gap-2.5">
            {['$0 / month', 'No credit card required', 'No annual contract', 'You own your menu & photos'].map(
              (item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1E293B] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <CheckCircle2 size={14} className="text-[#FFB612]" />
                  {item}
                </span>
              ),
            )}
          </div>
        </div>
      </section>

      {/* Four Plain-English Promises */}
      <section className="grid gap-4 md:grid-cols-2">
        {promises.map((item) => {
          const Icon = item.icon
          return (
            <article
              key={item.title}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300"
            >
              <div className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${item.accent}`}>
                <Icon size={22} />
              </div>
              <h2 className="mt-4 text-lg font-extrabold tracking-tight text-[#0F172A]">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.body}</p>
            </article>
          )
        })}
      </section>

      {/* 3-Step Exit Strip */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#003EF7] uppercase">How Leaving Works</p>
        <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#0F172A]">
          No awkwardness, no hoops — just three clean steps
        </h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {exitSteps.map((s) => (
            <div key={s.step} className="rounded-2xl border border-slate-200 bg-[#F8F9FC] p-4">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#003EF7] text-xs font-extrabold text-white">
                {s.step}
              </span>
              <h3 className="mt-3 text-base font-bold text-[#0F172A]">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Direct Local Contact & Next Steps */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#006400] uppercase">
              Veteran-Owned &amp; Woman-Owned · Green Bay, WI
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A]">
              Backed by a real handshake from Jim Murphy
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Questions before you try it? Want to see how your menu looks in Easy Read mode with dish photos? Reach out
              directly — or grab our 1-page printable Host Stand Cheat Sheet to show your team.
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-[#0F172A]">
              <a href="tel:+19207851219" className="inline-flex items-center gap-1.5 hover:text-[#003EF7]">
                <Phone size={15} className="text-[#003EF7]" />
                (920) 785-1219
              </a>
              <a href="mailto:murph@realwis.com" className="inline-flex items-center gap-1.5 hover:text-[#003EF7]">
                <Mail size={15} className="text-[#003EF7]" />
                murph@realwis.com
              </a>
              <a
                href="https://realwis.com/"
                target="_blank"
                rel="noreferrer"
                className="text-[#003EF7] hover:underline"
              >
                Real Wisconsin Website Design ↗
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-[#F8F9FC] p-5">
            <Link
              to="/signup"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#003EF7] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#0029B8]"
            >
              Add Your Restaurant Free
              <ArrowRight size={16} />
            </Link>
            <a
              href="/DineEase-Host-Stand-Cheat-Sheet.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#0F172A] hover:border-[#003EF7] hover:text-[#003EF7]"
            >
              <FileDown size={16} />
              Download Host Stand Cheat Sheet (PDF)
            </a>
            <p className="text-center text-xs text-slate-500">
              US Letter 8.5&quot; × 11&quot; · Ready to print or laminate for your host stand
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
