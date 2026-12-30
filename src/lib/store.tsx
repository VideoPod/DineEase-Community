import { LEGACY_VENUE_SLUGS } from '../components/DemoVenue'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createSeedState } from '../data/seed'
import type {
  AppState,
  DiningTable,
  FeaturedMenuItem,
  MenuCategory,
  PersistenceMode,
  Reservation,
  ReservationStatus,
  TableStatus,
  Venue,
  WaitlistEntry,
  WaitlistStatus,
} from '../types'
import { DEFAULT_SECTIONS } from '../types'
import { confirmationCode, slugify, uid } from './ids'
import { lockHost, readHostAuth, unlockHost } from './hostPin'
import {
  detectPhpBackend,
  loadState,
  phpCancelReservation,
  phpCancelWaitlist,
  phpCreateReservation,
  phpJoinWaitlist,
  phpAddVenue,
  phpDeleteVenue,
  phpSetVenuePin,
  phpUpdateFeaturedMenu,
  phpLookupBooking,
  phpLookupWaitlist,
  readGuestBooking,
  readGuestRefs,
  readGuestWaitlistEntry,
  rememberGuestBooking,
  rememberGuestWaitlist,
  saveLocalState,
  savePhpState,
  unlockPhpHost,
  type OwnerVenueInput,
} from './storage'
import { readOwnerKey } from './owner'

type StoreValue = {
  ready: boolean
  mode: PersistenceMode
  state: AppState
  venueBySlug: (slug: string) => Venue | undefined
  venueById: (id: string) => Venue | undefined
  updateVenue: (venueId: string, patch: Partial<Venue>) => Promise<void>
  addVenue: (input: OwnerVenueInput) => Promise<Venue>
  deleteVenue: (venueId: string) => Promise<void>
  setVenuePin: (venueId: string, hostPin: string) => Promise<void>
  refreshState: () => Promise<void>
  setMenu: (venueId: string, menu: MenuCategory[]) => Promise<void>
  updateFeaturedMenu: (venueId: string, featuredMenu: FeaturedMenuItem[]) => Promise<void>
  createReservation: (input: Omit<Reservation, 'id' | 'code' | 'status' | 'createdAt'> & { status?: ReservationStatus; website?: string }) => Promise<Reservation>
  updateReservation: (id: string, patch: Partial<Reservation>) => Promise<void>
  setReservationStatus: (id: string, status: ReservationStatus) => Promise<void>
  joinWaitlist: (input: Omit<WaitlistEntry, 'id' | 'status' | 'joinedAt'> & { website?: string }) => Promise<WaitlistEntry>
  updateWaitlist: (id: string, patch: Partial<WaitlistEntry>) => Promise<void>
  setWaitlistStatus: (id: string, status: WaitlistStatus) => Promise<void>
  cycleTable: (venueId: string, tableId: string) => Promise<void>
  seatWaitlistAtTable: (venueId: string, tableId: string, waitlistId: string) => Promise<void>
  promoteWaitlist: (waitlistId: string) => Promise<Reservation | undefined>
  unlockHostDashboard: (venueId: string, pin: string) => Promise<{ ok: boolean; error?: string }>
  lockHostDashboard: (venueId: string) => Promise<void>
  lookupReservation: (code: string) => Promise<Reservation | undefined>
  lookupWaitlistEntry: (id: string) => Promise<WaitlistEntry | undefined>
}

const StoreContext = createContext<StoreValue | null>(null)

function nextTableStatus(status: TableStatus): TableStatus {
  if (status === 'available') return 'reserved'
  if (status === 'reserved') return 'occupied'
  return 'available'
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<PersistenceMode>('local')
  const [state, setState] = useState<AppState>(createSeedState)
  const stateRef = useRef(state)
  const modeRef = useRef(mode)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  const persist = useCallback(async (next: AppState) => {
    const withVersion = { ...next, version: (stateRef.current.version || 0) + 1 }
    setState(withVersion)
    stateRef.current = withVersion
    if (modeRef.current === 'php') {
      try {
        if (!readHostAuth()) throw new Error('Host PIN required')
        const saved = await savePhpState(withVersion, stateRef.current.version - 1)
        setState(saved)
        stateRef.current = saved
      } catch {
        const fresh = await loadState('php')
        setState(fresh)
        stateRef.current = fresh
      }
    } else {
      saveLocalState(withVersion)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const php = await detectPhpBackend()
      const nextMode: PersistenceMode = php ? 'php' : 'local'
      const loaded = await loadState(nextMode)
      if (cancelled) return
      setMode(nextMode)
      setState(loaded)
      stateRef.current = loaded
      setReady(true)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    const tick = async () => {
      try {
        const loaded = await loadState(modeRef.current)
        if (loaded.version !== stateRef.current.version) {
          setState(loaded)
          stateRef.current = loaded
        }
      } catch {
        /* keep current snapshot */
      }
    }
    const id = window.setInterval(tick, mode === 'php' ? 4000 : 2500)
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'dineease.state.v1') void tick()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('storage', onStorage)
    }
  }, [ready, mode])

  const mutate = useCallback(
    async (recipe: (draft: AppState) => AppState) => {
      const next = recipe(structuredClone(stateRef.current))
      await persist(next)
    },
    [persist],
  )

  const value = useMemo<StoreValue>(() => {
    const venueBySlug = (slug: string) => {
      const exact = state.venues.find((v) => v.slug === slug)
      if (exact) return exact
      const replacement = Object.prototype.hasOwnProperty.call(LEGACY_VENUE_SLUGS, slug) ? LEGACY_VENUE_SLUGS[slug] : undefined
      return replacement ? state.venues.find((v) => v.slug === replacement) : undefined
    }
    const venueById = (id: string) => state.venues.find((v) => v.id === id)

    return {
      ready,
      mode,
      state,
      venueBySlug,
      venueById,
      updateVenue: async (venueId, patch) => {
        await mutate((draft) => {
          draft.venues = draft.venues.map((v) => (v.id === venueId ? { ...v, ...patch } : v))
          return draft
        })
        if (patch.hostPin) unlockHost(venueId, patch.hostPin)
      },
      refreshState: async () => {
        const loaded = await loadState(modeRef.current)
        setState(loaded)
        stateRef.current = loaded
      },
      addVenue: async ({ name, address, tagline, city, phone, hostPin, tableCount, hoursNote }) => {
        const venueName = name.trim()
        const venueAddress = (address || '').trim() || city?.trim() || 'Green Bay, WI'
        const venueTagline = (tagline || '').trim() || 'Neighborhood dining'
        const venueCity = (city || '').trim() || 'Green Bay, WI'
        const pin = /^\d{4}$/.test(hostPin || '') ? (hostPin as string) : ''
        if (!pin) throw new Error('A 4-digit host PIN is required')
        if (modeRef.current === 'php') {
          if (!readOwnerKey()) throw new Error('Owner key required to add a venue')
          const created = await phpAddVenue({
            name: venueName,
            address: venueAddress,
            tagline: venueTagline,
            city: venueCity,
            phone: phone || '',
            hostPin: pin,
            tableCount: tableCount || 8,
            hoursNote: hoursNote || '',
          })
          const loaded = await loadState('php')
          setState(loaded)
          stateRef.current = loaded
          return created
        }
        const slugBase = slugify(venueName) || 'new-venue'
        let slug = slugBase
        let n = 2
        while (stateRef.current.venues.some((v) => v.slug === slug)) {
          slug = `${slugBase}-${n}`
          n += 1
        }
        const count = tableCount && tableCount > 0 ? Math.min(40, tableCount) : 4
        const tables =
          tableCount && tableCount > 0
            ? Array.from({ length: count }, (_, index) => {
                const i = index + 1
                const section = i <= Math.ceil(count * 0.6) ? 'Main Dining' : 'Bar & Lounge'
                return {
                  id: uid('tbl'),
                  name: `${section === 'Main Dining' ? 'M' : 'B'}${i}`,
                  seats: i % 3 === 0 ? 2 : 4,
                  section,
                  status: 'available' as const,
                }
              })
            : [
                { id: uid('tbl'), name: 'M1', seats: 4, section: 'Main Dining', status: 'available' as const },
                { id: uid('tbl'), name: 'M2', seats: 2, section: 'Main Dining', status: 'available' as const },
                { id: uid('tbl'), name: 'B1', seats: 4, section: 'Bar & Lounge', status: 'available' as const },
                { id: uid('tbl'), name: 'F1', seats: 4, section: 'Fish Fry Overflow', status: 'available' as const },
              ]
        const venue: Venue = {
          id: uid('ven'),
          slug,
          name: venueName,
          address: venueAddress,
          city: venueCity,
          tagline: venueTagline,
          description: venueTagline,
          phone: phone || '',
          hoursNote: hoursNote || '',
          badges: [],
          hours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
            day,
            open: '11:00',
            close: '21:00',
            closed: day === 1,
          })),
          maxCoversPerSlot: tableCount && tableCount > 0 ? Math.max(8, tableCount * 2) : 24,
          packersGameDayMode: false,
          fridayFishFryMode: false,
          hostPin: pin,
          sections: tableCount && tableCount > 0 ? ['Main Dining', 'Bar & Lounge'] : [...DEFAULT_SECTIONS],
          blackouts: [],
          tables,
          featuredMenu: [],
          menu: [
            {
              id: uid('cat'),
              name: 'House Favorites',
              items: [
                {
                  id: uid('item'),
                  name: 'Butter Burger',
                  description: 'A house classic.',
                  price: 12,
                  featured: true,
                },
              ],
            },
          ],
        }
        await mutate((draft) => {
          draft.venues.push(venue)
          return draft
        })
        return venue
      },
      setVenuePin: async (venueId, hostPin) => {
        if (!/^\d{4}$/.test(hostPin)) throw new Error('Enter a 4-digit host PIN.')
        if (modeRef.current === 'php') {
          if (!readOwnerKey()) throw new Error('Owner key required to update a host PIN')
          const next = await phpSetVenuePin(venueId, hostPin)
          setState(next)
          stateRef.current = next
          return
        }
        await mutate((draft) => {
          draft.venues = draft.venues.map((v) => (v.id === venueId ? { ...v, hostPin, pinSet: true } : v))
          return draft
        })
      },
      deleteVenue: async (venueId) => {
        if (stateRef.current.venues.length <= 1) {
          throw new Error('Keep at least one venue')
        }
        if (modeRef.current === 'php') {
          if (!readOwnerKey()) throw new Error('Owner key required to remove a venue')
          await phpDeleteVenue(venueId)
          const loaded = await loadState('php')
          setState(loaded)
          stateRef.current = loaded
          return
        }
        await mutate((draft) => {
          draft.venues = draft.venues.filter((venue) => venue.id !== venueId)
          draft.reservations = draft.reservations.filter((reservation) => reservation.venueId !== venueId)
          draft.waitlist = draft.waitlist.filter((entry) => entry.venueId !== venueId)
          return draft
        })
      },
      setMenu: async (venueId, menu) => {
        await mutate((draft) => {
          draft.venues = draft.venues.map((v) => (v.id === venueId ? { ...v, menu } : v))
          return draft
        })
      },
      updateFeaturedMenu: async (venueId, featuredMenu) => {
        if (modeRef.current === 'php') {
          if (!readOwnerKey()) throw new Error('Owner key required to edit the featured menu')
          const saved = await phpUpdateFeaturedMenu(venueId, featuredMenu)
          setState(saved)
          stateRef.current = saved
          return
        }
        await mutate((draft) => {
          draft.venues = draft.venues.map((venue) => (venue.id === venueId ? { ...venue, featuredMenu } : venue))
          return draft
        })
      },
      createReservation: async (input) => {
        if (modeRef.current === 'php' && !readHostAuth()) {
          const saved = await phpCreateReservation(input)
          rememberGuestBooking(saved.reservation)
          setState(saved.state)
          stateRef.current = saved.state
          return saved.reservation
        }
        const { website: _website, ...reservationInput } = input
        const reservation: Reservation = {
          ...reservationInput,
          id: uid('res'),
          code: confirmationCode(),
          status: input.status ?? 'confirmed',
          createdAt: new Date().toISOString(),
        }
        await mutate((draft) => {
          draft.reservations.unshift(reservation)
          return draft
        })
        rememberGuestBooking(reservation)
        return reservation
      },
      updateReservation: async (id, patch) => {
        await mutate((draft) => {
          draft.reservations = draft.reservations.map((r) => (r.id === id ? { ...r, ...patch } : r))
          return draft
        })
      },
      setReservationStatus: async (id, status) => {
        if (modeRef.current === 'php' && !readHostAuth() && status === 'cancelled') {
          const current =
            stateRef.current.reservations.find((r) => r.id === id) ??
            readGuestRefs('booking')
              .map((code) => readGuestBooking(code))
              .find((reservation) => reservation?.id === id)
          if (!current?.code) return
          const next = await phpCancelReservation(current.code)
          rememberGuestBooking({ ...current, status: 'cancelled' })
          setState(next)
          stateRef.current = next
          return
        }
        await mutate((draft) => {
          const reservation = draft.reservations.find((r) => r.id === id)
          if (!reservation) return draft
          reservation.status = status
          const venue = draft.venues.find((v) => v.id === reservation.venueId)
          if (!venue) return draft
          if (status === 'seated' && reservation.tableId) {
            venue.tables = venue.tables.map((t) =>
              t.id === reservation.tableId
                ? { ...t, status: 'occupied', reservationId: reservation.id }
                : t,
            )
          }
          if (status === 'completed' || status === 'cancelled' || status === 'declined' || status === 'no-show') {
            venue.tables = venue.tables.map((t) =>
              t.reservationId === reservation.id || t.id === reservation.tableId
                ? { ...t, status: 'available', reservationId: undefined, waitlistId: undefined }
                : t,
            )
          }
          if (status === 'confirmed' && reservation.tableId) {
            venue.tables = venue.tables.map((t) =>
              t.id === reservation.tableId ? { ...t, status: 'reserved', reservationId: reservation.id } : t,
            )
          }
          return draft
        })
      },
      joinWaitlist: async (input) => {
        if (modeRef.current === 'php' && !readHostAuth()) {
          const saved = await phpJoinWaitlist(input)
          rememberGuestWaitlist(saved.entry)
          setState(saved.state)
          stateRef.current = saved.state
          return saved.entry
        }
        const { website: _website, ...waitlistInput } = input
        const entry: WaitlistEntry = {
          ...waitlistInput,
          id: uid('wl'),
          status: 'waiting',
          joinedAt: new Date().toISOString(),
        }
        await mutate((draft) => {
          draft.waitlist.push(entry)
          return draft
        })
        rememberGuestWaitlist(entry)
        return entry
      },
      updateWaitlist: async (id, patch) => {
        await mutate((draft) => {
          draft.waitlist = draft.waitlist.map((w) => (w.id === id ? { ...w, ...patch } : w))
          return draft
        })
      },
      setWaitlistStatus: async (id, status) => {
        if (modeRef.current === 'php' && !readHostAuth() && status === 'cancelled') {
          const next = await phpCancelWaitlist(id)
          const current = readGuestWaitlistEntry(id)
          if (current) rememberGuestWaitlist({ ...current, status: 'cancelled' })
          setState(next)
          stateRef.current = next
          return
        }
        await mutate((draft) => {
          draft.waitlist = draft.waitlist.map((w) =>
            w.id === id
              ? {
                  ...w,
                  status,
                  notifiedAt: status === 'notified' ? new Date().toISOString() : w.notifiedAt,
                }
              : w,
          )
          if (status === 'seated' || status === 'cancelled' || status === 'no-show') {
            draft.venues = draft.venues.map((venue) => ({
              ...venue,
              tables: venue.tables.map((t) =>
                t.waitlistId === id
                  ? { ...t, status: status === 'seated' ? 'occupied' : 'available', waitlistId: status === 'seated' ? id : undefined }
                  : t,
              ),
            }))
          }
          return draft
        })
      },
      cycleTable: async (venueId, tableId) => {
        await mutate((draft) => {
          draft.venues = draft.venues.map((venue) => {
            if (venue.id !== venueId) return venue
            return {
              ...venue,
              tables: venue.tables.map((t) => {
                if (t.id !== tableId) return t
                const status = nextTableStatus(t.status)
                return {
                  ...t,
                  status,
                  reservationId: status === 'available' ? undefined : t.reservationId,
                  waitlistId: status === 'available' ? undefined : t.waitlistId,
                }
              }),
            }
          })
          return draft
        })
      },
      seatWaitlistAtTable: async (venueId, tableId, waitlistId) => {
        await mutate((draft) => {
          draft.waitlist = draft.waitlist.map((w) => (w.id === waitlistId ? { ...w, status: 'seated' } : w))
          draft.venues = draft.venues.map((venue) => {
            if (venue.id !== venueId) return venue
            return {
              ...venue,
              tables: venue.tables.map((t) =>
                t.id === tableId ? { ...t, status: 'occupied', waitlistId, reservationId: undefined } : t,
              ),
            }
          })
          return draft
        })
      },
      promoteWaitlist: async (waitlistId) => {
        const entry = stateRef.current.waitlist.find((w) => w.id === waitlistId)
        if (!entry) return undefined
        const now = new Date()
        const minutes = now.getMinutes() < 30 ? '00' : '30'
        const time = `${String(now.getHours()).padStart(2, '0')}:${minutes}`
        const reservation: Reservation = {
          id: uid('res'),
          code: confirmationCode(),
          venueId: entry.venueId,
          guestName: entry.guestName,
          partySize: entry.partySize,
          date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
          time,
          notes: entry.tags.join(', '),
          phone: entry.phone,
          email: entry.email,
          status: 'seated',
          createdAt: new Date().toISOString(),
        }
        await mutate((draft) => {
          draft.reservations.unshift(reservation)
          draft.waitlist = draft.waitlist.map((w) => (w.id === waitlistId ? { ...w, status: 'seated' } : w))
          const venue = draft.venues.find((v) => v.id === entry.venueId)
          if (venue) {
            const open = venue.tables.find((t) => t.status === 'available' && t.seats >= entry.partySize)
              ?? venue.tables.find((t) => t.status === 'available')
            if (open) {
              reservation.tableId = open.id
              venue.tables = venue.tables.map((t) =>
                t.id === open.id
                  ? { ...t, status: 'occupied', reservationId: reservation.id, waitlistId }
                  : t,
              )
            }
          }
          return draft
        })
        return reservation
      },
      unlockHostDashboard: async (venueId, pin) => {
        if (modeRef.current === 'php') {
          try {
            const full = await unlockPhpHost(venueId, pin)
            unlockHost(venueId, pin)
            setState(full)
            stateRef.current = full
            return { ok: true }
          } catch (error) {
            return { ok: false, error: error instanceof Error ? error.message : 'PIN does not match' }
          }
        }
        const venue = stateRef.current.venues.find((item) => item.id === venueId)
        if (!venue) return { ok: false, error: 'That PIN does not match this venue.' }
        if (!/^\d{4}$/.test(venue.hostPin || '')) {
          return { ok: false, error: "This venue's PIN hasn't been set yet — ask the DineEase owner." }
        }
        if (venue.hostPin !== pin) return { ok: false, error: 'That PIN does not match this venue.' }
        unlockHost(venueId, pin)
        return { ok: true }
      },
      lockHostDashboard: async (venueId) => {
        lockHost(venueId)
        if (modeRef.current === 'php') {
          const fresh = await loadState('php')
          setState(fresh)
          stateRef.current = fresh
        }
      },
      lookupReservation: async (code) => {
        const local = stateRef.current.reservations.find((r) => r.code.toLowerCase() === code.toLowerCase())
        if (local?.guestName) return local
        const cached = readGuestBooking(code)
        if (modeRef.current !== 'php') return local ?? cached
        const remote = await phpLookupBooking(code)
        if (remote) rememberGuestBooking(remote)
        return remote ?? cached
      },
      lookupWaitlistEntry: async (id) => {
        const local = stateRef.current.waitlist.find((entry) => entry.id === id)
        if (local?.guestName) return local
        const cached = readGuestWaitlistEntry(id)
        if (modeRef.current !== 'php') return local ?? cached
        const remote = await phpLookupWaitlist(id)
        if (remote) rememberGuestWaitlist(remote)
        return remote ?? cached
      },
    }
  }, [mode, mutate, persist, ready, state])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}

export function tableTone(status: DiningTable['status']): string {
  if (status === 'available') return 'bg-emerald-50 border-emerald-300 text-emerald-800'
  if (status === 'reserved') return 'bg-amber-50 border-amber-300 text-amber-800'
  return 'bg-rose-50 border-rose-300 text-rose-800'
}
