import { ExternalLink, LockKeyhole } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { StatusBadge, reservationTone, waitlistTone } from '../components/Badges'
import { ContactLinks } from '../components/ContactLinks'
import { HostPinGate, useHostLock } from '../components/HostPinGate'
import { elapsedLabel, formatTime, todayISO, weekdayName } from '../lib/dates'
import { isFourDigitPin } from '../lib/hostPin'
import { uid } from '../lib/ids'
import { tableReadyBody } from '../lib/phone'
import { activeWaitlist, remainingCovers, slotsForDate } from '../lib/slots'
import { tableTone, useStore } from '../lib/store'
import type { Blackout, MenuCategory, ReservationStatus, Venue } from '../types'

const TABS = ['Overview', 'Reservations', 'Floor Plan', 'Waitlist', 'Menu & Hours', 'QR Kit'] as const

export function HostDashboard() {
  const { slug } = useParams()
  const store = useStore()
  const venue = slug ? store.venueBySlug(slug) : undefined
  if (!venue) return <p className="rounded-2xl bg-white p-6">Venue not found.</p>
  return (
    <HostPinGate venue={venue}>
      <HostDashboardInner venue={venue} />
    </HostPinGate>
  )
}

function HostDashboardInner({ venue }: { venue: Venue }) {
  const store = useStore()
  const lock = useHostLock()
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview')
  const [day, setDay] = useState(todayISO())
  const today = todayISO()

  const reservations = useMemo(
    () => store.state.reservations.filter((r) => r.venueId === venue.id),
    [store.state.reservations, venue.id],
  )
  const waitlist = activeWaitlist(store.state.waitlist, venue.id)

  const todays = reservations.filter((r) => r.date === today && r.status !== 'cancelled' && r.status !== 'declined')
  const covers = todays.reduce((sum, r) => sum + r.partySize, 0)
  const occupied = venue.tables.filter((t) => t.status === 'occupied').length
  const occupancy = venue.tables.length ? Math.round((occupied / venue.tables.length) * 100) : 0
  const arrived = reservations.filter((r) => r.date === today && ['completed', 'seated', 'no-show'].includes(r.status))
  const noShows = arrived.filter((r) => r.status === 'no-show').length
  const noShowPct = arrived.length ? Math.round((noShows / arrived.length) * 100) : 0

  const exportCsv = () => {
    const rows = [
      ['code', 'guest', 'party', 'date', 'time', 'status', 'notes', 'phone'],
      ...reservations.map((r) => [r.code, r.guestName, String(r.partySize), r.date, r.time, r.status, r.notes, r.phone]),
    ]
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${venue.slug}-reservations.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/host" className="text-sm font-semibold text-[#003EF7]">
            ← All venues
          </Link>
          <h1 className="mt-1 text-3xl font-extrabold">{venue.name}</h1>
          <p className="text-sm text-slate-500">{venue.address}</p>
        </div>
        <div className="no-print grid w-full shrink-0 grid-cols-2 gap-2 sm:flex sm:w-auto sm:self-center">
          <Link
            to={`/venue/${venue.slug}`}
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl sm:gap-2 bg-[#003EF7] px-1.5 py-3 text-[13px] leading-tight font-bold text-white shadow-md hover:bg-[#0029B8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003EF7] sm:px-5 sm:text-sm"
          >
            <ExternalLink size={18} aria-hidden="true" className="shrink-0" />
            Open Guest Page
          </Link>
          <button
            type="button"
            onClick={lock}
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl sm:gap-2 border border-[#0F172A] bg-[#0F172A] px-1.5 py-3 text-[13px] leading-tight font-bold text-white shadow-md hover:bg-[#1E293B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003EF7] sm:px-5 sm:text-sm"
          >
            <LockKeyhole size={18} aria-hidden="true" className="shrink-0 text-[#FFB612]" />
            Lock Dashboard
          </button>
        </div>
      </div>

      <div className="no-print flex gap-2 overflow-x-auto pb-1">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${
              tab === item ? 'bg-[#0F172A] text-white' : 'bg-white text-slate-600'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {tab === 'Overview' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <Kpi label="Today's reservations" value={String(todays.length)} />
            <Kpi label="Total covers" value={String(covers)} />
            <Kpi label="Occupancy" value={`${occupancy}%`} />
            <Kpi label="No-show" value={`${noShowPct}%`} />
            <Kpi label="Active waitlist" value={String(waitlist.length)} />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <ToggleCard
              title="Packers Game Day Mode"
              detail="Tightens pacing, raises wait estimates, and flags game-day parties."
              on={venue.packersGameDayMode}
              onToggle={() => void store.updateVenue(venue.id, { packersGameDayMode: !venue.packersGameDayMode })}
            />
            <ToggleCard
              title="Friday Fish Fry Mode"
              detail="Adds overflow capacity and highlights fish-fry walk-ins."
              on={venue.fridayFishFryMode}
              onToggle={() => void store.updateVenue(venue.id, { fridayFishFryMode: !venue.fridayFishFryMode })}
            />
          </div>
          {venue.packersGameDayMode ? (
            <p className="rounded-2xl bg-[#006400] px-4 py-3 text-sm font-semibold text-white">
              Packers Game Day Mode is on — watch large parties and Lambeau Window turns.
            </p>
          ) : null}
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-full bg-[#003EF7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0029B8]"
          >
            Export CSV
          </button>
        </div>
      ) : null}

      {tab === 'Reservations' ? <ReservationsTab venue={venue} day={day} setDay={setDay} reservations={reservations} /> : null}

      {tab === 'Floor Plan' ? <FloorPlanTab venue={venue} waitlistName={waitlist[0]?.guestName} waitlistId={waitlist[0]?.id} /> : null}

      {tab === 'Waitlist' ? <WaitlistTab venue={venue} waitlist={waitlist} /> : null}

      {tab === 'Menu & Hours' ? <MenuHours venueId={venue.id} /> : null}

      {tab === 'QR Kit' ? (
        <div className="rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">Table QR & waitlist poster</h2>
          <p className="mt-1 text-sm text-slate-500">
            Open the print kit for a clean tabletop card and host-stand poster. Print hides the dashboard chrome.
          </p>
          <Link
            to={`/host/${venue.slug}/print`}
            className="mt-4 inline-flex rounded-full bg-[#003EF7] px-4 py-2 text-sm font-semibold text-white"
          >
            Open printable QR kit
          </Link>
        </div>
      ) : null}
    </div>
  )
}

function ReservationsTab({
  venue,
  day,
  setDay,
  reservations,
}: {
  venue: Venue
  day: string
  setDay: (value: string) => void
  reservations: ReturnType<typeof useStore>['state']['reservations']
}) {
  const store = useStore()
  const [open, setOpen] = useState(false)
  const [guestName, setGuestName] = useState('')
  const [phone, setPhone] = useState('')
  const [partySize, setPartySize] = useState(2)
  const [date, setDate] = useState(todayISO())
  const [time, setTime] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const slots = slotsForDate(venue, date)

  const save = async () => {
    if (!guestName.trim() || !time) {
      setError('Add a guest name and a 30-minute time slot.')
      return
    }
    await store.createReservation({
      venueId: venue.id,
      guestName: guestName.trim(),
      partySize,
      date,
      time,
      notes,
      phone,
      email: '',
      status: 'confirmed',
    })
    setGuestName('')
    setPhone('')
    setNotes('')
    setTime('')
    setError('')
    setOpen(false)
    setDay(date)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="text-sm font-semibold">
          Day view
          <input
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
            className="ml-2 rounded-xl border border-slate-200 px-2 py-1"
          />
        </label>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="rounded-full bg-[#003EF7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0029B8]"
        >
          + Add Phone Booking
        </button>
      </div>

      {open ? (
        <section className="rounded-3xl bg-white p-4 shadow-sm">
          <h2 className="font-bold">Phone booking</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <input value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Guest name" className="rounded-2xl border border-slate-200 px-3 py-2" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="rounded-2xl border border-slate-200 px-3 py-2" />
            <select value={partySize} onChange={(e) => setPartySize(Number(e.target.value))} className="rounded-2xl border border-slate-200 px-3 py-2">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  Party of {n}
                </option>
              ))}
            </select>
            <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setTime('') }} className="rounded-2xl border border-slate-200 px-3 py-2" />
            <select value={time} onChange={(e) => setTime(e.target.value)} className="rounded-2xl border border-slate-200 px-3 py-2 md:col-span-2">
              <option value="">Choose a 30-minute slot</option>
              {slots.map((slot) => (
                <option key={slot} value={slot}>
                  {formatTime(slot)} · {remainingCovers(venue, store.state.reservations, date, slot)} left
                </option>
              ))}
            </select>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes" className="rounded-2xl border border-slate-200 px-3 py-2 md:col-span-2" />
          </div>
          {error ? <p className="mt-2 text-sm font-semibold text-rose-600">{error}</p> : null}
          <button type="button" onClick={() => void save()} className="mt-3 rounded-full bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white">
            Save confirmed booking
          </button>
        </section>
      ) : null}

      {reservations
        .filter((r) => r.date === day)
        .sort((a, b) => a.time.localeCompare(b.time))
        .map((reservation) => (
          <article key={reservation.id} className="rounded-3xl bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold">
                  {formatTime(reservation.time)} · {reservation.guestName}
                </p>
                <p className="text-sm text-slate-500">
                  Party of {reservation.partySize} · {reservation.code}
                  {reservation.phone ? ` · ${reservation.phone}` : ''}
                  {reservation.notes ? ` · ${reservation.notes}` : ''}
                </p>
              </div>
              <StatusBadge tone={reservationTone(reservation.status)}>{reservation.status}</StatusBadge>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <ContactLinks phone={reservation.phone} />
              {reservationActions(reservation.status).map(([status, label]) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => void store.setReservationStatus(reservation.id, status)}
                  className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold"
                >
                  {label}
                </button>
              ))}
            </div>
          </article>
        ))}
    </div>
  )
}

function FloorPlanTab({
  venue,
  waitlistName,
  waitlistId,
}: {
  venue: Venue
  waitlistName?: string
  waitlistId?: string
}) {
  const store = useStore()
  const [editing, setEditing] = useState(false)
  const [sectionName, setSectionName] = useState('')
  const sections = venue.sections?.length ? venue.sections : Array.from(new Set(venue.tables.map((t) => t.section)))

  const saveLayout = (patch: Partial<Venue>) => {
    void store.updateVenue(venue.id, patch)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {editing ? 'Edit sections and tables, then turn Edit Layout off to seat guests.' : 'Tap a table to cycle Available → Reserved → Occupied.'}
        </p>
        <button
          type="button"
          onClick={() => setEditing((value) => !value)}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${editing ? 'bg-[#0F172A] text-white' : 'bg-white border border-slate-200'}`}
        >
          {editing ? 'Done editing' : 'Edit Layout'}
        </button>
      </div>

      {editing ? (
        <div className="flex flex-wrap gap-2">
          <input
            value={sectionName}
            onChange={(e) => setSectionName(e.target.value)}
            placeholder="New section, e.g. Patio"
            className="rounded-2xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => {
              const name = sectionName.trim()
              if (!name || sections.includes(name)) return
              saveLayout({ sections: [...sections, name] })
              setSectionName('')
            }}
            className="rounded-full bg-[#003EF7] px-3 py-2 text-sm font-semibold text-white"
          >
            Add section
          </button>
        </div>
      ) : null}

      {sections.map((section) => {
        const tables = venue.tables.filter((t) => t.section === section)
        if (!editing && tables.length === 0) return null
        return (
          <section key={section} className="rounded-3xl bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {editing ? (
                <input
                  defaultValue={section}
                  onBlur={(e) => {
                    const next = e.target.value.trim()
                    if (!next || next === section) return
                    saveLayout({
                      sections: sections.map((item) => (item === section ? next : item)),
                      tables: venue.tables.map((table) => (table.section === section ? { ...table, section: next } : table)),
                    })
                  }}
                  className="font-bold outline-none"
                />
              ) : (
                <h2 className="font-bold">{section}</h2>
              )}
              {editing ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      saveLayout({
                        tables: [
                          ...venue.tables,
                          { id: uid('tbl'), name: `T${venue.tables.length + 1}`, seats: 4, section, status: 'available' },
                        ],
                      })
                    }
                    className="text-xs font-semibold text-[#003EF7]"
                  >
                    Add table
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      saveLayout({
                        sections: sections.filter((item) => item !== section),
                        tables: venue.tables.filter((table) => table.section !== section),
                      })
                    }
                    className="text-xs font-semibold text-rose-600"
                  >
                    Delete section
                  </button>
                </div>
              ) : null}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
              {tables.map((table) => (
                <div key={table.id} className={`rounded-2xl border p-3 ${tableTone(table.status)}`}>
                  {editing ? (
                    <div className="space-y-2">
                      <input
                        defaultValue={table.name}
                        onBlur={(e) =>
                          saveLayout({
                            tables: venue.tables.map((item) =>
                              item.id === table.id ? { ...item, name: e.target.value.trim() || item.name } : item,
                            ),
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1 text-sm font-bold"
                      />
                      <input
                        type="number"
                        min={1}
                        defaultValue={table.seats}
                        onBlur={(e) =>
                          saveLayout({
                            tables: venue.tables.map((item) =>
                              item.id === table.id ? { ...item, seats: Math.max(1, Number(e.target.value) || 1) } : item,
                            ),
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => saveLayout({ tables: venue.tables.filter((item) => item.id !== table.id) })}
                        className="text-xs font-semibold text-rose-600"
                      >
                        Delete table
                      </button>
                    </div>
                  ) : (
                    <>
                      <button type="button" onClick={() => void store.cycleTable(venue.id, table.id)} className="w-full text-left">
                        <p className="text-lg font-extrabold">{table.name}</p>
                        <p className="text-xs font-semibold uppercase">{table.status}</p>
                        <p className="text-xs">{table.seats} seats</p>
                      </button>
                      {waitlistId && waitlistName && table.status === 'available' ? (
                        <button
                          type="button"
                          onClick={() => void store.seatWaitlistAtTable(venue.id, table.id, waitlistId)}
                          className="mt-2 w-full rounded-full bg-[#0F172A] px-2 py-1 text-[11px] font-semibold text-white"
                        >
                          Seat {waitlistName}
                        </button>
                      ) : null}
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function WaitlistTab({
  venue,
  waitlist,
}: {
  venue: Venue
  waitlist: ReturnType<typeof activeWaitlist>
}) {
  const store = useStore()
  const [open, setOpen] = useState(false)
  const [guestName, setGuestName] = useState('')
  const [phone, setPhone] = useState('')
  const [partySize, setPartySize] = useState(2)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  const save = async () => {
    if (!guestName.trim()) {
      setError('Add a guest name for the walk-in.')
      return
    }
    await store.joinWaitlist({
      venueId: venue.id,
      guestName: guestName.trim(),
      partySize,
      phone,
      email: '',
      tags: [],
      notes: notes.trim(),
    })
    setGuestName('')
    setPhone('')
    setNotes('')
    setError('')
    setOpen(false)
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="rounded-full bg-[#003EF7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0029B8]"
        >
          + Add Walk-In
        </button>
      </div>
      {open ? (
        <section className="rounded-3xl bg-white p-4 shadow-sm">
          <h2 className="font-bold">Walk-in party</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <input value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Guest name" className="rounded-2xl border border-slate-200 px-3 py-2" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="rounded-2xl border border-slate-200 px-3 py-2" />
            <select value={partySize} onChange={(e) => setPartySize(Number(e.target.value))} className="rounded-2xl border border-slate-200 px-3 py-2">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  Party of {n}
                </option>
              ))}
            </select>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes" className="rounded-2xl border border-slate-200 px-3 py-2" />
          </div>
          {error ? <p className="mt-2 text-sm font-semibold text-rose-600">{error}</p> : null}
          <button type="button" onClick={() => void save()} className="mt-3 rounded-full bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white">
            Add to waitlist
          </button>
        </section>
      ) : null}
      {waitlist.length === 0 ? <p className="text-sm text-slate-500">No parties waiting.</p> : null}
      {waitlist.map((entry, index) => (
        <article key={entry.id} className="rounded-3xl bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold">
                #{index + 1} · {entry.guestName}
              </p>
              <p className="text-sm text-slate-500">
                Party of {entry.partySize} · waiting {elapsedLabel(entry.joinedAt)}
                {entry.phone ? ` · ${entry.phone}` : ''}
                {entry.tags.length ? ` · ${entry.tags.join(', ')}` : ''}
                {entry.notes && !entry.tags.includes(entry.notes) ? ` · ${entry.notes}` : ''}
              </p>
            </div>
            <StatusBadge tone={waitlistTone(entry.status)}>{entry.status}</StatusBadge>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <ContactLinks
              phone={entry.phone}
              smsLabel="Text Ready"
              smsBody={tableReadyBody(entry.guestName, venue.name)}
              onText={() => void store.setWaitlistStatus(entry.id, 'notified')}
            />
            <button
              type="button"
              onClick={() => void store.setWaitlistStatus(entry.id, 'notified')}
              className="rounded-full bg-[#003EF7] px-3 py-1.5 text-xs font-semibold text-white"
            >
              Notify Ready
            </button>
            <button
              type="button"
              onClick={() => void store.promoteWaitlist(entry.id)}
              className="rounded-full bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white"
            >
              Seat Now
            </button>
            <button
              type="button"
              onClick={() => void store.setWaitlistStatus(entry.id, 'cancelled')}
              className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold"
            >
              Remove
            </button>
          </div>
        </article>
      ))}
    </div>
  )
}

function reservationActions(status: ReservationStatus): Array<[ReservationStatus, string]> {
  if (status === 'pending') return [['confirmed', 'Approve'], ['declined', 'Decline'], ['cancelled', 'Cancel']]
  if (status === 'confirmed') return [['seated', 'Seat'], ['cancelled', 'Cancel'], ['no-show', 'No-show']]
  if (status === 'seated') return [['completed', 'Complete']]
  return []
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
      <p className="mt-2 text-2xl font-extrabold">{value}</p>
    </div>
  )
}

function ToggleCard({
  title,
  detail,
  on,
  onToggle,
}: {
  title: string
  detail: string
  on: boolean
  onToggle: () => void
}) {
  return (
    <button type="button" onClick={onToggle} className="rounded-3xl bg-white p-4 text-left shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold">{title}</p>
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${on ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100'}`}>
          {on ? 'On' : 'Off'}
        </span>
      </div>
      <p className="mt-2 text-sm text-slate-500">{detail}</p>
    </button>
  )
}

function MenuHours({ venueId }: { venueId: string }) {
  const { venueById, updateVenue, setMenu } = useStore()
  const venue = venueById(venueId)
  const [categoryName, setCategoryName] = useState('')
  const [pin, setPin] = useState(venue?.hostPin || '')
  const [pinError, setPinError] = useState('')
  const [blackoutDate, setBlackoutDate] = useState(todayISO())
  const [allDay, setAllDay] = useState(true)
  const [startTime, setStartTime] = useState('17:00')
  const [endTime, setEndTime] = useState('21:00')
  const [reason, setReason] = useState('')
  if (!venue) return null

  const saveHours = (day: number, patch: Partial<(typeof venue.hours)[number]>) => {
    void updateVenue(venue.id, {
      hours: venue.hours.map((h) => (h.day === day ? { ...h, ...patch } : h)),
    })
  }

  const updateMenu = (menu: MenuCategory[]) => {
    void setMenu(venue.id, menu)
  }

  const addBlackout = () => {
    if (!reason.trim()) return
    const entry: Blackout = {
      id: uid('blk'),
      date: blackoutDate,
      allDay,
      startTime,
      endTime,
      reason: reason.trim(),
    }
    void updateVenue(venue.id, { blackouts: [...(venue.blackouts ?? []), entry] })
    setReason('')
  }

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="font-bold">Venue settings</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="text-sm font-semibold">
            Name
            <input
              defaultValue={venue.name}
              onBlur={(e) => void updateVenue(venue.id, { name: e.target.value })}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2"
            />
          </label>
          <label className="text-sm font-semibold">
            Phone
            <input
              defaultValue={venue.phone}
              onBlur={(e) => void updateVenue(venue.id, { phone: e.target.value })}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2"
            />
          </label>
          <label className="text-sm font-semibold md:col-span-2">
            Address
            <input
              defaultValue={venue.address}
              onBlur={(e) => void updateVenue(venue.id, { address: e.target.value })}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2"
            />
          </label>
          <label className="text-sm font-semibold">
            Max covers per 30-min slot
            <input
              type="number"
              defaultValue={venue.maxCoversPerSlot}
              onBlur={(e) => void updateVenue(venue.id, { maxCoversPerSlot: Number(e.target.value) || 1 })}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2"
            />
          </label>
          <label className="text-sm font-semibold">
            4-digit host PIN
            <input
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2"
            />
          </label>
        </div>
        {pinError ? <p className="mt-2 text-sm font-semibold text-rose-600">{pinError}</p> : null}
        <button
          type="button"
          onClick={() => {
            if (!isFourDigitPin(pin)) {
              setPinError('PIN must be exactly 4 digits.')
              return
            }
            setPinError('')
            void updateVenue(venue.id, { hostPin: pin })
          }}
          className="mt-3 rounded-full bg-[#003EF7] px-4 py-2 text-sm font-semibold text-white"
        >
          Save PIN
        </button>
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="font-bold">Blackout Dates & Private Events</h2>
        <p className="mt-1 text-sm text-slate-500">Close the whole day or block a time range for holidays and buyouts.</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="text-sm font-semibold">
            Date
            <input type="date" value={blackoutDate} onChange={(e) => setBlackoutDate(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2" />
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold md:mt-6">
            <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
            All day
          </label>
          {!allDay ? (
            <>
              <label className="text-sm font-semibold">
                Start time
                <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2" />
              </label>
              <label className="text-sm font-semibold">
                End time
                <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2" />
              </label>
            </>
          ) : null}
          <label className="text-sm font-semibold md:col-span-2">
            Reason
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder='Christmas Day — Closed or Private Party Buyout'
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-2"
            />
          </label>
        </div>
        <button type="button" onClick={addBlackout} className="mt-3 rounded-full bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white">
          Add blackout
        </button>
        <ul className="mt-4 space-y-2">
          {(venue.blackouts ?? []).length === 0 ? <li className="text-sm text-slate-500">No blackout dates yet.</li> : null}
          {(venue.blackouts ?? []).map((blackout) => (
            <li key={blackout.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F8F9FC] px-3 py-2 text-sm">
              <span>
                <strong>{blackout.date}</strong> · {blackout.allDay ? 'All day' : `${formatTime(blackout.startTime)} – ${formatTime(blackout.endTime)}`} · {blackout.reason}
              </span>
              <button
                type="button"
                onClick={() => void updateVenue(venue.id, { blackouts: venue.blackouts.filter((item) => item.id !== blackout.id) })}
                className="text-xs font-semibold text-rose-600"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="font-bold">Hours</h2>
        <div className="mt-3 space-y-2">
          {venue.hours.map((h) => (
            <div key={h.day} className="grid grid-cols-[7rem_1fr_1fr_auto] items-center gap-2 text-sm">
              <span className="font-semibold">{weekdayName(h.day)}</span>
              <input
                type="time"
                value={h.open}
                onChange={(e) => saveHours(h.day, { open: e.target.value })}
                className="rounded-xl border border-slate-200 px-2 py-1"
              />
              <input
                type="time"
                value={h.close === '00:00' ? '23:59' : h.close}
                onChange={(e) => saveHours(h.day, { close: e.target.value })}
                className="rounded-xl border border-slate-200 px-2 py-1"
              />
              <label className="flex items-center gap-1 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={h.closed}
                  onChange={(e) => saveHours(h.day, { closed: e.target.checked })}
                />
                Closed
              </label>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Menu</h2>
          <div className="flex gap-2">
            <input
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder="New category"
              className="rounded-xl border border-slate-200 px-2 py-1 text-sm"
            />
            <button
              type="button"
              onClick={() => {
                if (!categoryName.trim()) return
                updateMenu([...venue.menu, { id: uid('cat'), name: categoryName.trim(), items: [] }])
                setCategoryName('')
              }}
              className="rounded-full bg-[#003EF7] px-3 py-1 text-xs font-semibold text-white"
            >
              Add
            </button>
          </div>
        </div>
        {venue.menu.map((category) => (
          <div key={category.id} className="rounded-3xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <input
                defaultValue={category.name}
                onBlur={(e) =>
                  updateMenu(venue.menu.map((c) => (c.id === category.id ? { ...c, name: e.target.value } : c)))
                }
                className="font-bold outline-none"
              />
              <button
                type="button"
                onClick={() => updateMenu(venue.menu.filter((c) => c.id !== category.id))}
                className="text-xs font-semibold text-rose-600"
              >
                Delete category
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {category.items.map((item) => (
                <div key={item.id} className="grid gap-2 rounded-2xl bg-[#F8F9FC] p-3 md:grid-cols-[1fr_1fr_5rem_auto]">
                  <input
                    defaultValue={item.name}
                    onBlur={(e) =>
                      updateMenu(
                        venue.menu.map((c) =>
                          c.id === category.id
                            ? {
                                ...c,
                                items: c.items.map((i) => (i.id === item.id ? { ...i, name: e.target.value } : i)),
                              }
                            : c,
                        ),
                      )
                    }
                    className="rounded-xl border border-slate-200 px-2 py-1 text-sm"
                  />
                  <input
                    defaultValue={item.description}
                    onBlur={(e) =>
                      updateMenu(
                        venue.menu.map((c) =>
                          c.id === category.id
                            ? {
                                ...c,
                                items: c.items.map((i) =>
                                  i.id === item.id ? { ...i, description: e.target.value } : i,
                                ),
                              }
                            : c,
                        ),
                      )
                    }
                    className="rounded-xl border border-slate-200 px-2 py-1 text-sm"
                  />
                  <input
                    type="number"
                    step="0.25"
                    defaultValue={item.price}
                    onBlur={(e) =>
                      updateMenu(
                        venue.menu.map((c) =>
                          c.id === category.id
                            ? {
                                ...c,
                                items: c.items.map((i) =>
                                  i.id === item.id ? { ...i, price: Number(e.target.value) || 0 } : i,
                                ),
                              }
                            : c,
                        ),
                      )
                    }
                    className="rounded-xl border border-slate-200 px-2 py-1 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateMenu(
                        venue.menu.map((c) =>
                          c.id === category.id ? { ...c, items: c.items.filter((i) => i.id !== item.id) } : c,
                        ),
                      )
                    }
                    className="text-xs font-semibold text-rose-600"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                updateMenu(
                  venue.menu.map((c) =>
                    c.id === category.id
                      ? {
                          ...c,
                          items: [
                            ...c.items,
                            { id: uid('item'), name: 'New item', description: 'Description', price: 0 },
                          ],
                        }
                      : c,
                  ),
                )
              }
              className="mt-3 text-sm font-semibold text-[#003EF7]"
            >
              Add item
            </button>
          </div>
        ))}
      </section>
    </div>
  )
}
