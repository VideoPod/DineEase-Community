import { ChevronDown, ChevronUp, Play } from 'lucide-react'
import { useState } from 'react'
import { BUNNY_VIDEOS, BunnyVideo } from './BunnyVideo'

const PLAY_BASE_URL = 'https://knowthyselfgame.com/'
const DISCORD_URL = 'https://discord.gg/S2f7k3ZvG8'

type Props = {
  venueSlug?: string
  venueName?: string
  variant: 'booking' | 'waitlist' | 'venue'
  collapsible?: boolean
  defaultVideoOpen?: boolean
}

export function buildSocratesPlayUrl(venueName?: string): string {
  if (!venueName || !venueName.trim()) return PLAY_BASE_URL
  return `${PLAY_BASE_URL}?venue=${encodeURIComponent(venueName.trim())}`
}

export function SocratesCard({
  venueName,
  variant,
  collapsible = false,
  defaultVideoOpen = true,
}: Props) {
  const [videoOpen, setVideoOpen] = useState(() => {
    if (!collapsible) return defaultVideoOpen
    if (defaultVideoOpen && typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(min-width: 768px)').matches
    }
    return false
  })

  const playUrl = buildSocratesPlayUrl(venueName)

  const title =
    variant === 'venue'
      ? 'Play The Socrates Challenge while you wait!'
      : 'Waiting for your table? Play The Socrates Challenge!'

  const detail =
    variant === 'booking'
      ? 'A free table game for couples and friends. Pass the phone, see how well you know each other, and enjoy the wait while the kitchen gets your table ready.'
      : variant === 'venue'
        ? 'A free, zero-signup table game for couples and friends — pass the phone and see how well you really know each other while you wait for your food.'
        : 'Keep the table laughing while you wait. No signup — just a few quick questions made for couples and friends sharing a night out.'

  return (
    <section className="overflow-hidden rounded-3xl border border-[#D4AF37]/50 bg-[#0F172A] text-white shadow-lg">
      <div className="bg-gradient-to-r from-[#D4AF37] via-[#FFB612] to-[#D4AF37] px-5 py-2 text-center text-xs font-semibold tracking-[0.18em] text-[#0F172A] uppercase">
        A hospitality perk from your hosts · DineEase by Real Wisconsin Website Design
      </div>
      <div className="space-y-4 px-5 py-5 sm:py-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#FFB612] uppercase">
            The Socrates Challenge™
          </p>
          {venueName ? (
            <span className="rounded-full border border-[#D4AF37]/40 bg-[#1E293B] px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
              Compliments of {venueName}
            </span>
          ) : null}
        </div>

        <h2 className="text-2xl leading-tight font-bold">{title}</h2>
        <p className="text-sm leading-relaxed text-slate-200">{detail}</p>

        {collapsible ? (
          <div>
            <button
              type="button"
              onClick={() => setVideoOpen((open) => !open)}
              aria-expanded={videoOpen}
              className="inline-flex w-full items-center justify-between gap-2 rounded-2xl border border-[#D4AF37]/40 bg-[#1E293B] px-4 py-2.5 text-left text-sm font-semibold text-[#FFB612] transition hover:border-[#FFB612] hover:bg-[#1E293B]/80"
            >
              <span className="inline-flex items-center gap-2">
                <Play size={15} className="shrink-0 fill-current" />
                {videoOpen ? 'Hide 30-second video' : 'Watch how it works (30 sec)'}
              </span>
              {videoOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>
        ) : null}

        {videoOpen ? (
          <BunnyVideo
            guid={BUNNY_VIDEOS.howToPlay.guid}
            title={BUNNY_VIDEOS.howToPlay.title}
            musicCredit={BUNNY_VIDEOS.howToPlay.musicCredit}
            theme="dark"
          />
        ) : null}

        <a
          href={playUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-full items-center justify-center rounded-2xl bg-[#D4AF37] px-4 py-3.5 text-center text-base font-bold text-[#0F172A] shadow-md transition hover:bg-[#FFB612]"
        >
          Play The Socrates Challenge
        </a>

        <p className="text-center text-xs text-slate-400">
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[#FFB612] underline-offset-2 hover:underline"
          >
            Join the show Discord
          </a>
          {' · '}
          knowthyselfgame.com · zero signup · made for the table
        </p>
      </div>
    </section>
  )
}
