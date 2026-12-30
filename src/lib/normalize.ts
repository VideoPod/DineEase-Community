import { migrateLegacyDemoVenue } from '../data/demoMigration'
import { defaultFeaturedMenu } from '../data/featuredMenu'
import { normalizeFeaturedItem } from './featuredMenu'
import { DEFAULT_SECTIONS, type AppState, type Venue } from '../types'

const DEMO_PHONES: Record<string, string> = {
  res_1: '(920) 555-0101',
  res_2: '(920) 555-0102',
  res_3: '(920) 555-0103',
  res_4: '(920) 555-0104',
  res_5: '(920) 555-0105',
  res_6: '(920) 555-0106',
  res_7: '(920) 555-0107',
  res_8: '(920) 555-0108',
  res_9: '(920) 555-0109',
  wl_1: '(920) 555-0201',
  wl_2: '(920) 555-0202',
  wl_3: '(920) 555-0203',
  wl_4: '(920) 555-0204',
  wl_5: '(920) 555-0205',
}

function normalizeVenue(original: Venue): Venue {
  const venue = migrateLegacyDemoVenue(original)
  const tableSections = venue.tables.map((table) => table.section).filter(Boolean)
  const sections = Array.from(
    new Set([...(venue.sections?.length ? venue.sections : DEFAULT_SECTIONS), ...tableSections]),
  )
  const hostPin = typeof venue.hostPin === 'string' && /^\d{4}$/.test(venue.hostPin) ? venue.hostPin : ''
  return {
    ...venue,
    hostPin,
    pinSet: venue.pinSet === true || /^\d{4}$/.test(hostPin),
    sections,
    blackouts: Array.isArray(venue.blackouts) ? venue.blackouts : [],
    featuredMenu: Array.isArray(venue.featuredMenu)
      ? venue.featuredMenu
          .map((item, index) => normalizeFeaturedItem(item, index))
          .filter((item): item is NonNullable<typeof item> => item !== null)
      : defaultFeaturedMenu(venue.slug),
  }
}

const legacySampleCodes: Record<string, string> = {"DE-KROLL1": "DE-DEMO1", "DE-KROLL2": "DE-DEMO2", "DE-KROLL3": "DE-DEMO3", "DE-HINT1": "DE-DEMO4", "DE-HINT2": "DE-DEMO5", "DE-HINT3": "DE-DEMO6", "DE-SARD1": "DE-DEMO7"}

export function normalizeState(state: AppState): AppState {
  const migratedVenueIds = new Set(
    state.venues.filter((venue) => migrateLegacyDemoVenue(venue) !== venue).map((venue) => venue.id),
  )
  return {
    ...state,
    venues: state.venues.map(normalizeVenue),
    reservations: state.reservations.map((reservation) => ({
      ...reservation,
      code:
        migratedVenueIds.has(reservation.venueId) &&
        /^res_[1-9]$/.test(reservation.id) &&
        Object.prototype.hasOwnProperty.call(legacySampleCodes, reservation.code)
          ? legacySampleCodes[reservation.code]
          : reservation.code,
      phone: reservation.phone || (reservation.guestName ? DEMO_PHONES[reservation.id] || '' : ''),
    })),
    waitlist: state.waitlist.map((entry) => ({
      ...entry,
      phone: entry.phone || (entry.guestName ? DEMO_PHONES[entry.id] || '' : ''),
      notes: entry.notes ?? '',
    })),
  }
}

export function stateNeedsMigration(before: AppState, after: AppState): boolean {
  return JSON.stringify(before) !== JSON.stringify(after)
}
