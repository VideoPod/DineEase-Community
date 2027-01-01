import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Download, ExternalLink, Mail, Phone } from 'lucide-react'
import { BUNNY_VIDEOS, BunnyVideo, bunnyEmbedUrl } from '../components/BunnyVideo'
import { appBase } from '../lib/api'

// Anchored to the app root so links work from both /kit and /kit/.
const kitFile = (file: string) => `${appBase()}kit/${file}`
const downloadFile = (file: string) => `${appBase()}downloads/${file}`


type PrintableFlyer = {
  title: string
  subtitle: string
  audience: string
  file: string
}

const printableFlyers: PrintableFlyer[] = [
  {
    title: 'DineEase: How It Works (Portrait)',
    subtitle: '8.5×11 in one-page flyer for restaurant owners',
    audience: 'For owners',
    file: 'DineEase-How-It-Works-Portrait.pdf',
  },
  {
    title: 'DineEase: How It Works (Landscape)',
    subtitle: '11×8.5 in 3-panel show-and-tell flyer for owners',
    audience: 'For owners',
    file: 'DineEase-How-It-Works-Landscape.pdf',
  },
  {
    title: 'The Socrates Challenge: How to Play (Portrait)',
    subtitle: '8.5×11 in one-page guide for waiting guests & couples',
    audience: 'For guests',
    file: 'Socrates-How-To-Play-Portrait.pdf',
  },
  {
    title: 'The Socrates Challenge: How to Play (Landscape)',
    subtitle: '11×8.5 in 3-panel table guide for waiting guests',
    audience: 'For guests',
    file: 'Socrates-How-To-Play-Landscape.pdf',
  },
]

const whatsNew = [
  {
    date: 'Jan 1, 2027',
    text: 'New: 50-second How It Works video.',
  },
  {
    date: 'Jan 1, 2027',
    text: 'New downloads: DineEase How It Works flyers (portrait & landscape) and The Socrates Challenge How to Play flyers.',
  },
  {
    date: 'Dec 31, 2026',
    text: 'Owner & Press Kit page launched.',
  },
]

const FULL_KIT = 'DineEase-Owner-Kit-2026-12-31.zip'

type Doc = {
  title: string
  description: string
  preview: string
  files: { file: string; label: string }[]
}

const docs: Doc[] = [
  {
    title: 'Kit contents / About DineEase',
    description: 'A one-page overview of DineEase and everything included in this kit.',
    preview: 'previews/kit-contents.png',
    files: [{ file: 'DineEase-Kit-Contents-About.pdf', label: 'Download PDF' }],
  },
  {
    title: 'Owner Next Steps',
    description: 'What happens next: Jim walks you through setting up DineEase for your restaurant.',
    preview: 'previews/next-steps.png',
    files: [{ file: 'DineEase-Owner-Next-Steps.pdf', label: 'Download PDF' }],
  },
  {
    title: 'Trifold Brochure',
    description: 'A printable two-page brochure explaining what DineEase offers your restaurant.',
    preview: 'previews/trifold.png',
    files: [{ file: 'DineEase-Trifold-White-Paper-Updated.pdf', label: 'Download PDF' }],
  },
  {
    title: 'Host Orientation Guide',
    description: 'Four illustrated pages that walk owners and new hosts through each shift.',
    preview: 'previews/host-guide.png',
    files: [{ file: 'DineEase-Host-Orientation-Guide.pdf', label: 'Download PDF' }],
  },
  {
    title: 'Host Stand Cheat Sheet',
    description: 'A one-page quick reference to print and keep at the host stand.',
    preview: 'previews/cheat-sheet.png',
    files: [{ file: 'DineEase-Host-Stand-Cheat-Sheet.pdf', label: 'Download PDF' }],
  },
  {
    title: 'Business Card — Front',
    description: 'Printable sheet of DineEase business cards, ready to cut and share.',
    preview: 'previews/business-card-front.png',
    files: [{ file: 'DineEase-BC1515-FRONT.pdf', label: 'Download PDF' }],
  },
  {
    title: 'Business Card — Back',
    description: 'Printable back sides of the DineEase business cards.',
    preview: 'previews/business-card-back.png',
    files: [{ file: 'DineEase-BC1515-BACK.pdf', label: 'Download PDF' }],
  },
]

const button =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-3 text-center text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003EF7]'
const primary = `${button} bg-[#003EF7] text-white hover:bg-[#0029B8]`
const secondary = `${button} border border-slate-300 bg-white text-[#0F172A] hover:border-[#003EF7]`

function DownloadLink({
  file,
  children,
  className = secondary,
  label,
}: {
  file: string
  children: ReactNode
  className?: string
  label?: string
}) {
  return (
    <a href={kitFile(file)} download={file.split('/').pop()} className={className} aria-label={label}>
      <Download size={17} className="shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </a>
  )
}

function Video({ video }: { video: { guid: string; title: string } }) {
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-950">
      <iframe
        src={bunnyEmbedUrl(video.guid)}
        title={video.title}
        loading="lazy"
        allow="accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture"
        allowFullScreen
        className="absolute inset-0 h-full w-full border-0"
      />
    </div>
  )
}

export function KitPage() {
  useEffect(() => {
    const previous = document.title
    document.title = 'DineEase Owner & Press Kit — Free Downloads'
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <div className="space-y-10 pb-2 [overflow-wrap:anywhere] sm:space-y-12 sm:[overflow-wrap:normal]">
      <section className="overflow-hidden rounded-3xl bg-[#0F172A] text-white">
        <div className="grid items-center gap-6 p-5 sm:p-8 lg:grid-cols-[1.15fr_0.85fr] lg:p-10">
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-[0.15em] text-[#FFB612] uppercase">
              For restaurant owners &amp; press
            </p>
            <h1 className="mt-3 text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">
              DineEase Owner &amp; Press Kit
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-200">
              Online reservations, a live waitlist, and mobile photo menus for local restaurants. Nothing to install —
              it all works in your web browser.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
              DineEase is free for restaurants in exchange for promoting{' '}
              <a
                href="https://knowthyselfgame.com/"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[#FFB612] underline underline-offset-2"
              >
                The Socrates Challenge
              </a>
              , a free table game for your guests.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <DownloadLink file={FULL_KIT} className={`${button} bg-[#FFB612] text-[#0F172A] hover:bg-[#ffc642]`}>
                Download the Full Kit (ZIP)
              </DownloadLink>
              <Link
                to="/signup"
                className={`${button} border border-white/30 text-white hover:border-[#FFB612]`}
              >
                Add Your Restaurant
              </Link>
            </div>
            <p className="mt-3 text-xs text-slate-300">Includes printable PDFs, logos, brand images, and QR codes.</p>
          </div>
          <img
            src={`${appBase()}og.jpg`}
            alt="DineEase online reservations and live waitlist beside a restaurant meal"
            className="h-auto w-full rounded-2xl object-cover"
            width={1200}
            height={630}
          />
        </div>
      </section>

      <section aria-labelledby="how-it-works-video-heading" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <p className="text-xs font-bold tracking-[0.15em] text-[#003EF7] uppercase">New video</p>
        <h2 id="how-it-works-video-heading" className="mt-1 text-2xl font-extrabold tracking-tight">
          See How It Works in 50 Seconds
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Sign up, add your menu, and start taking reservations. It's free, and there's nothing to install.
        </p>
        <BunnyVideo
          guid={BUNNY_VIDEOS.howItWorks.guid}
          title={BUNNY_VIDEOS.howItWorks.title}
          musicCredit={BUNNY_VIDEOS.howItWorks.musicCredit}
          theme="light"
          className="mx-auto mt-6 max-w-4xl"
        />
      </section>

      <section aria-labelledby="whats-new-heading" className="rounded-3xl border border-amber-200 bg-amber-50/70 p-5 sm:p-6">
        <p id="whats-new-heading" className="text-xs font-bold tracking-[0.15em] text-[#9A6B0A] uppercase">
          What&apos;s New
        </p>
        <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#0F172A]">
          {whatsNew.map((item) => (
            <li key={item.date + item.text} className="flex flex-col gap-0.5 sm:flex-row sm:gap-2">
              <span className="shrink-0 font-bold text-[#0F172A]">{item.date} —</span>
              <span className="text-slate-700">{item.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="printable-flyers-heading">
        <p className="text-xs font-bold tracking-[0.15em] text-[#003EF7] uppercase">New printable flyers</p>
        <h2 id="printable-flyers-heading" className="mt-1 text-2xl font-extrabold tracking-tight">
          How It Works &amp; How to Play flyers
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Big print, plenty of white space, and readable screenshots — ready to print for owners and restaurant tables.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {printableFlyers.map((flyer) => (
            <article
              key={flyer.file}
              className="flex min-w-0 flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div>
                <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-[#0F172A]">
                  {flyer.audience}
                </span>
                <h3 className="mt-3 text-lg font-extrabold tracking-tight text-[#0F172A]">{flyer.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{flyer.subtitle}</p>
              </div>
              <div className="mt-5 flex flex-col gap-2.5 min-[380px]:flex-row">
                <a
                  href={downloadFile(flyer.file)}
                  download={flyer.file}
                  className={`${primary} min-h-12 flex-1 text-base`}
                  aria-label={`Download ${flyer.title} (PDF)`}
                >
                  <Download size={18} className="shrink-0" aria-hidden="true" />
                  <span>Download PDF</span>
                </a>
                <a
                  href={downloadFile(flyer.file)}
                  target="_blank"
                  rel="noreferrer"
                  className={`${secondary} min-h-12`}
                  aria-label={`View ${flyer.title} (PDF)`}
                >
                  View <ExternalLink size={15} aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold tracking-[0.15em] text-[#003EF7] uppercase">Watch</p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight">See DineEase in 60 seconds</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              A quick look at how DineEase works for your restaurant.
            </p>
          </div>
          <DownloadLink file="DineEase-Promo-For-Restaurants-2026-12-30.mp4" className={`${secondary} shrink-0`}>
            Download video (MP4, 13 MB)
          </DownloadLink>
        </div>
        <div className="mx-auto max-w-4xl">
          <Video video={BUNNY_VIDEOS.restaurants} />
        </div>
        <details className="mx-auto mt-4 max-w-4xl">
          <summary className="cursor-pointer py-2 text-sm font-semibold text-[#003EF7]">
            More videos: DineEase for guests and how to play
          </summary>
          <div className="mt-3 grid gap-5 md:grid-cols-2">
            {[BUNNY_VIDEOS.guests, BUNNY_VIDEOS.howToPlay].map((video) => (
              <div key={video.guid} className="min-w-0">
                <Video video={video} />
                <h3 className="mt-2 text-sm font-semibold">{video.title}</h3>
              </div>
            ))}
          </div>
        </details>
        <p className="mx-auto mt-3 max-w-4xl text-xs leading-relaxed text-slate-500">
          Music: &quot;Funkorama&quot; and &quot;George Street Shuffle&quot; by Kevin MacLeod (
          <a href="https://incompetech.com" target="_blank" rel="noreferrer" className="underline">
            incompetech.com
          </a>
          ),{' '}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            CC BY 4.0
          </a>
          . Please keep this credit when sharing the videos.
        </p>
      </section>

      <section>
        <p className="text-xs font-bold tracking-[0.15em] text-[#003EF7] uppercase">Download &amp; print</p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight">Guides and print materials</h2>
        <p className="mt-2 text-sm text-slate-600">Download individual PDF documents or get everything in one ZIP file.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {docs.map((doc) => (
            <article key={doc.title} className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <a
                href={kitFile(doc.files[0].file)}
                target="_blank"
                rel="noreferrer"
                aria-label={`View ${doc.title} (PDF)`}
                className="flex h-44 items-center justify-center overflow-hidden bg-slate-100 px-6 pt-5"
              >
                <img
                  src={kitFile(doc.preview)}
                  alt=""
                  loading="lazy"
                  className={
                    doc.preview.includes('business-card')
                      ? 'max-h-full w-full max-w-[280px] rounded-md object-contain shadow-sm'
                      : 'h-full w-full object-contain object-bottom'
                  }
                />
              </a>
              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <h3 className="text-lg font-bold">{doc.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{doc.description}</p>
                <div className="mt-4 flex flex-col gap-2 min-[380px]:flex-row">
                  {doc.files.map((f) => (
                    <DownloadLink
                      key={f.file}
                      file={f.file}
                      className={`${primary} flex-1`}
                      label={`Download ${doc.title} (PDF)`}
                    >
                      {f.label}
                    </DownloadLink>
                  ))}
                  <a
                    href={kitFile(doc.files[0].file)}
                    target="_blank"
                    rel="noreferrer"
                    className={secondary}
                    aria-label={`View ${doc.title} (PDF)`}
                  >
                    View <ExternalLink size={15} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-xl font-extrabold tracking-tight">Logos &amp; brand images</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            For media coverage, partner pages, and social posts. More images are in the full kit.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Photo credits: The 10 DineEase demo dish photos and the DineEase brand and sharing images are AI-generated images made with a Google AI image tool (ImageFX / Gemini; exact tool pending confirmation). No real people or real restaurants are pictured.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <img src={kitFile('brand-images/DineEase-Logo-Blue.png')} alt="Blue DineEase logo" className="h-20 w-20" loading="lazy" />
            <img src={kitFile('brand-images/DineEase-Logo-Navy.png')} alt="Navy DineEase logo" className="h-20 w-20" loading="lazy" />
            <img
              src={kitFile('brand-images/DineEase-Social-Preview.jpg')}
              alt="DineEase social preview image"
              className="h-20 min-w-0 flex-1 rounded-xl object-cover"
              loading="lazy"
            />
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <DownloadLink file="brand-images/DineEase-Logo-Blue.png">Blue logo (PNG)</DownloadLink>
            <DownloadLink file="brand-images/DineEase-Logo-Navy.png">Navy logo (PNG)</DownloadLink>
            <DownloadLink file="brand-images/DineEase-Logo-Blue.svg">Blue logo (SVG)</DownloadLink>
            <DownloadLink file="brand-images/DineEase-Social-Preview.jpg">Social image (JPG)</DownloadLink>
          </div>
        </div>
        <div className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-xl font-extrabold tracking-tight">QR codes</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">Scan to visit, or download a code to print and share.</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[
              { file: 'qr-codes/DineEase-QR-Home.png', title: 'DineEase home', url: 'dineease.realwis.com' },
              { file: 'qr-codes/DineEase-QR-Signup.png', title: 'Restaurant sign-up', url: 'dineease.realwis.com/signup' },
            ].map((qr) => (
              <div key={qr.file} className="flex min-w-0 flex-col items-center text-center">
                <img src={kitFile(qr.file)} alt={`QR code for ${qr.title}`} className="h-auto w-full max-w-32 rounded-lg border border-slate-200 bg-white" loading="lazy" />
                <h3 className="mt-2 text-sm font-bold">{qr.title}</h3>
                <p className="mb-3 mt-1 text-xs text-slate-500">{qr.url}</p>
                <DownloadLink file={qr.file} className={`${secondary} mt-auto w-full !px-2`} label={`Download QR code for ${qr.title}`}>
                  Download PNG
                </DownloadLink>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-3xl bg-[#0F172A] p-5 text-white sm:p-8">
        <div className="grid gap-6 md:grid-cols-[1fr_1fr] md:items-center">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">Questions? Talk with Jim.</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-200">
              For restaurant setup, partnerships, or press questions, contact Jim Murphy at Real Wisconsin Website
              Design in Green Bay, WI. Veteran-owned and woman-owned.
            </p>
          </div>
          <address className="space-y-3 text-sm not-italic">
            <p className="text-lg font-bold">Jim Murphy</p>
            <a href="tel:+19207851219" className="flex items-center gap-3 text-slate-100 hover:text-[#FFB612]">
              <Phone size={18} className="shrink-0 text-[#FFB612]" aria-hidden="true" /> (920) 785-1219
            </a>
            <a href="mailto:murph@realwis.com" className="flex items-center gap-3 text-slate-100 hover:text-[#FFB612]">
              <Mail size={18} className="shrink-0 text-[#FFB612]" aria-hidden="true" /> murph@realwis.com
            </a>
            <a
              href="https://realwis.com/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 text-slate-100 hover:text-[#FFB612]"
            >
              <ExternalLink size={18} className="shrink-0 text-[#FFB612]" aria-hidden="true" /> realwis.com
            </a>
          </address>
        </div>
      </section>
    </div>
  )
}
