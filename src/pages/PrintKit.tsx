import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { HostPinGate } from '../components/HostPinGate'
import { useStore } from '../lib/store'

export function PrintKit() {
  const { slug } = useParams()
  const { venueBySlug } = useStore()
  const venue = slug ? venueBySlug(slug) : undefined
  const [bookQr, setBookQr] = useState('')
  const [playQr, setPlayQr] = useState('')

  const bookUrl = venue ? `${window.location.origin}/venue/${venue.slug}` : ''
  const playUrl = 'https://knowthyselfgame.com/'

  useEffect(() => {
    if (!bookUrl || !playUrl) return
    void QRCode.toDataURL(bookUrl, { margin: 1, width: 280, color: { dark: '#0F172A', light: '#FFFFFF' } }).then(
      setBookQr,
    )
    void QRCode.toDataURL(playUrl, { margin: 1, width: 280, color: { dark: '#0F172A', light: '#FFFFFF' } }).then(
      setPlayQr,
    )
  }, [bookUrl, playUrl])

  if (!venue) return <p className="rounded-2xl bg-white p-6">Venue not found.</p>

  return (
    <HostPinGate venue={venue}>
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to={`/host/${venue.slug}`} className="text-sm font-semibold text-[#003EF7]">
            ← Back to dashboard
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold">Printable table QR & waitlist poster</h1>
          <p className="text-sm text-slate-500">Print this page. Navigation, buttons, and instructions stay off the paper.</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-full bg-[#003EF7] px-4 py-2 text-sm font-semibold text-white"
        >
          Print
        </button>
      </div>

      <article className="print-sheet mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-semibold tracking-[0.22em] text-[#003EF7] uppercase">DineEase table card</p>
        <h2 className="mt-2 text-3xl font-extrabold">{venue.name}</h2>
        <p className="mt-1 text-sm text-slate-500">{venue.address}</p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            {bookQr ? <img src={bookQr} alt="Join waitlist or book a table" className="mx-auto h-40 w-40" /> : null}
            <p className="mt-2 text-sm font-bold">Join Waitlist / Book a Table</p>
          </div>
          <div>
            {playQr ? <img src={playQr} alt="Play The Socrates Challenge" className="mx-auto h-40 w-40" /> : null}
            <p className="mt-2 text-sm font-bold">Play The Socrates Challenge™ While You Wait</p>
          </div>
        </div>
        <p className="mt-6 text-xs text-slate-500">Powered by DineEase • Real Wisconsin Website Design • Green Bay, WI</p>
      </article>

      <article className="print-sheet mx-auto max-w-3xl rounded-3xl border-4 border-[#0F172A] bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-semibold tracking-[0.22em] text-[#0F172A] uppercase">Host stand poster</p>
        <h2 className="mt-2 text-4xl font-extrabold">Welcome to {venue.name}</h2>
        <p className="mt-2 text-slate-600">Scan to join the live waitlist or book a table. Then play while you wait.</p>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div className="rounded-3xl bg-[#F8F9FC] p-5">
            {bookQr ? <img src={bookQr} alt="Join waitlist or book a table" className="mx-auto h-52 w-52" /> : null}
            <p className="mt-3 text-lg font-extrabold">Join Waitlist / Book a Table</p>
          </div>
          <div className="rounded-3xl bg-[#0F172A] p-5 text-white">
            {playQr ? <img src={playQr} alt="Play The Socrates Challenge" className="mx-auto h-52 w-52 rounded-xl bg-white p-2" /> : null}
            <p className="mt-3 text-lg font-extrabold text-[#FFB612]">Play The Socrates Challenge™ While You Wait</p>
          </div>
        </div>
      </article>
    </div>
    </HostPinGate>
  )
}
