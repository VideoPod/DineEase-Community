const PLAY_URL = 'https://knowthyselfgame.com/'
const DISCORD_URL = 'https://discord.gg/S2f7k3ZvG8'

type Props = {
  venueSlug?: string
  variant: 'booking' | 'waitlist'
}

export function SocratesCard({ variant }: Props) {
  const title = 'Waiting for your table? Play The Socrates Challenge!'
  const detail =
    variant === 'booking'
      ? 'A free table game for couples and friends. Pass the phone, see how well you know each other, and enjoy the wait while the kitchen gets your table ready.'
      : 'Keep the table laughing while you wait. No signup — just a few quick questions made for couples and friends sharing a night out.'

  return (
    <section className="overflow-hidden rounded-3xl border border-[#D4AF37]/50 bg-[#0F172A] text-white shadow-lg">
      <div className="bg-gradient-to-r from-[#D4AF37] via-[#FFB612] to-[#D4AF37] px-5 py-2 text-center text-xs font-semibold tracking-[0.18em] text-[#0F172A] uppercase">
        A hospitality perk from your hosts · DineEase by Real Wisconsin Website Design
      </div>
      <div className="space-y-4 px-5 py-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#FFB612] uppercase">The Socrates Challenge™</p>
        <h2 className="text-2xl leading-tight font-bold">{title}</h2>
        <p className="text-sm leading-relaxed text-slate-200">{detail}</p>
        <a
          href={PLAY_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-full items-center justify-center rounded-2xl bg-[#D4AF37] px-4 py-3 text-center text-sm font-bold text-[#0F172A] transition hover:bg-[#FFB612]"
        >
          Play The Socrates Challenge™
        </a>
        <p className="text-center text-xs text-slate-400">
          <a href={DISCORD_URL} target="_blank" rel="noreferrer" className="font-semibold text-[#FFB612] underline-offset-2 hover:underline">
            Join the show Discord
          </a>
          {' · '}
          knowthyselfgame.com · zero signup · made for the table
        </p>
      </div>
    </section>
  )
}
