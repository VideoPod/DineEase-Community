export const BUNNY_LIBRARY_ID = '833690'

export const BUNNY_VIDEOS = {
  restaurants: {
    guid: '8d6cfcdb-1717-4c4d-85fd-881c204e21f7',
    title: 'DineEase: Free Reservations, Waitlist & Photo Menus for Restaurants',
    musicCredit: 'Music: "Funkorama" by Kevin MacLeod (incompetech.com), CC BY 4.0.',
  },
  guests: {
    guid: '70fa6ea1-474b-447d-8ad5-c16fae02701d',
    title: 'The Socrates Challenge: Play While You Wait (DineEase for Guests)',
    musicCredit: 'Music: "George Street Shuffle" by Kevin MacLeod (incompetech.com), CC BY 4.0.',
  },
  howToPlay: {
    guid: '0c53af3e-67c5-44af-83f6-07e2256b47b8',
    title: 'How to Play The Socrates Challenge in 30 Seconds',
    musicCredit: 'Music: "Funkorama" by Kevin MacLeod (incompetech.com), CC BY 4.0.',
  },
  howItWorks: {
    guid: '9de9ea87-b132-485b-8290-7e1d7aa1927f',
    title: 'DineEase - How It Works (50s)',
    musicCredit: 'Music: "Groove Grove" by Kevin MacLeod (incompetech.com), CC BY 4.0.',
  },
} as const

export function bunnyEmbedUrl(guid: string): string {
  return `https://iframe.mediadelivery.net/embed/${BUNNY_LIBRARY_ID}/${guid}?autoplay=false&preload=true&responsive=true`
}

type BunnyVideoProps = {
  guid: string
  title: string
  musicCredit: string
  theme?: 'light' | 'dark'
  className?: string
}

export function BunnyVideo({ guid, title, musicCredit, theme = 'light', className = '' }: BunnyVideoProps) {
  return (
    <div className={className}>
      <div
        className={`relative aspect-video w-full overflow-hidden rounded-2xl border ${
          theme === 'dark' ? 'border-[#D4AF37]/30 bg-slate-950' : 'border-slate-200 bg-slate-950'
        } shadow-sm`}
      >
        <iframe
          src={bunnyEmbedUrl(guid)}
          title={title}
          loading="lazy"
          allow="accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      </div>
      <p
        className={`mt-2 text-[11px] leading-snug ${
          theme === 'dark' ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        {musicCredit}
      </p>
    </div>
  )
}
