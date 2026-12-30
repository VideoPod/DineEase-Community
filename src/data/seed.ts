import { addDaysISO, todayISO } from '../lib/dates'
import type {
  AppState,
  DayHours,
  DiningTable,
  MenuCategory,
  TableSection,
  Venue,
} from '../types'
import { DEFAULT_SECTIONS } from '../types'
import { defaultFeaturedMenu } from './featuredMenu'

function hours(spec: Partial<Record<number, [string, string] | 'closed'>>): DayHours[] {
  return [0, 1, 2, 3, 4, 5, 6].map((day) => {
    const value = spec[day]
    if (!value || value === 'closed') {
      return { day, open: '11:00', close: '21:00', closed: true }
    }
    return { day, open: value[0], close: value[1], closed: false }
  })
}

function table(
  id: string,
  name: string,
  seats: number,
  section: TableSection,
  status: DiningTable['status'] = 'available',
): DiningTable {
  return { id, name, seats, section, status }
}

function menu(categories: Array<[string, Array<[string, string, number, boolean?]>]>): MenuCategory[] {
  return categories.map(([name, items], ci) => ({
    id: `cat_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${ci}`,
    name,
    items: items.map(([itemName, description, price, featured], ii) => ({
      id: `item_${ci}_${ii}`,
      name: itemName,
      description,
      price,
      featured,
    })),
  }))
}

const krollsMenu = menu([
  [
    'House Favorites',
    [
      ['Butter Burger', 'The Green Bay classic — a juicy patty finished with a generous butter baste.', 11.5, true],
      ['Cheese Curds', 'Beer-battered Wisconsin curds with ranch.', 9.25, true],
      ['Beer-Battered Perch Fish Fry', 'Friday tradition with potato pancake, rye, and slaw.', 16.95, true],
    ],
  ],
  [
    'From the Grill',
    [
      ['Bratwurst Platter', 'Sheboygan brat, grilled onions, and a toasted bun.', 12.5],
      ['Patty Melt', 'Butter-basted patty, Swiss, and grilled onions on rye.', 13.25],
    ],
  ],
  [
    'Sweets & Sips',
    [
      ['Kringle', 'Flaky Racine-style pastry, rotating flavor.', 4.5],
      ['Spotted Cow', 'New Glarus lager on tap.', 6],
    ],
  ],
])

const hinterlandMenu = menu([
  [
    'Wood-Fired',
    [
      ['Butter Burger', 'House-style butter burger with aged cheddar and brewery sauce.', 14, true],
      ['Cheese Curds', 'Hand-cut curds with beer mustard.', 10, true],
      ['Wood-Fired Perch', 'Lightly crisped perch with lemon butter.', 18.5, true],
    ],
  ],
  [
    'House Plates',
    [
      ['Bratwurst Platter', 'House brat, kraut, and a soft pretzel.', 13.75],
      ['Brewery Flatbread', 'Roasted vegetables, mozzarella, and herbs.', 14.5],
    ],
  ],
  [
    'Brews & Finish',
    [
      ['Kringle', 'Warm slice with coffee.', 5],
      ['House IPA', 'Flagship craft IPA.', 7],
    ],
  ],
])

const cantinaMenu = menu([
  [
    'Cantina Classics',
    [
      ['Cheese Curds', 'Chipotle ranch on the side.', 9.5, true],
      ['Butter Burger', 'Pepper jack, pickled jalapeño, chipotle aioli.', 13, true],
      ['Friday Fish Fry Tacos', 'Beer-battered perch, cabbage, lime crema.', 15.5, true],
    ],
  ],
  [
    'Shareables',
    [
      ['Bratwurst Platter', 'Cantina brat with peppers and onions.', 12.95],
      ['Patio Nachos', 'Queso, pico, and pickled onion.', 12],
    ],
  ],
  [
    'Sweets',
    [
      ['Kringle', 'Cinnamon sugar dusting.', 4.75],
      ['Game Day Margarita', 'Classic lime, salted rim.', 9],
    ],
  ],
])

const sardineMenu = menu([
  [
    'Downtown Favorites',
    [
      ['Butter Burger', 'Late-night butter burger with tavern onions.', 12, true],
      ['Cheese Curds', 'Crispy curds, comeback sauce.', 8.95, true],
      ['Beer-Battered Perch Fish Fry', 'Friday plate with potato pancake.', 15.95, true],
    ],
  ],
  [
    'Tavern Plates',
    [
      ['Bratwurst Platter', 'Two brats, mustard, and chips.', 11.5],
      ['Walleye Sandwich', 'Crisp walleye, tartar, brioche.', 14.25],
    ],
  ],
  [
    'After Hours',
    [
      ['Kringle', 'Warm slice, vanilla cream.', 4.25],
      ['Old Fashioned', 'Wisconsin style, sweet or sour.', 8],
    ],
  ],
])

const deadHeadMenu = menu([
  [
    'Neighborhood Plates',
    [
      ['Butter Burger', 'Simple, butter-basted, neighborhood style.', 11, true],
      ['Cheese Curds', 'Basket of curds with ranch.', 8.5, true],
      ['Friday Fish Fry', 'Perch or walleye, choice of sides.', 15.25, true],
    ],
  ],
  [
    'Show Night',
    [
      ['Bratwurst Platter', 'Grilled brat and house chips.', 11.25],
      ['Loaded Tots', 'Cheese, curds, and scallion.', 9.75],
    ],
  ],
  [
    'Sweets & Pours',
    [
      ['Kringle', 'Shareable slice.', 4],
      ['Live-Show Lager', 'Easy-drinking house pour.', 5.5],
    ],
  ],
])

const RAW_VENUES: Array<Omit<Venue, 'hostPin' | 'sections' | 'blackouts'>> = [
  {
    id: 'ven_krolls',
    slug: "golden-curd-supper-club",
    name: "Golden Curd Supper Club",
    address: "Demo address 1, Green Bay, WI",
    city: 'Green Bay, WI',
    tagline: "Iconic butter burgers, cheese curds, Friday perch fish fry",
    description: "A Green Bay institution for butter burgers, squeaky cheese curds, and a Friday perch fish fry that fills the dining room.",
    isDemo: true,
    phone: '(920) 555-0142',
    badges: ['friday-fish-fry'],
    hours: hours({
      0: ['11:00', '20:00'],
      1: 'closed',
      2: ['11:00', '21:00'],
      3: ['11:00', '21:00'],
      4: ['11:00', '21:00'],
      5: ['11:00', '22:00'],
      6: ['11:00', '22:00'],
    }),
    maxCoversPerSlot: 28,
    packersGameDayMode: false,
    fridayFishFryMode: true,
    tables: [
      table('k1', 'W1', 4, 'Window Seating', 'occupied'),
      table('k2', 'W2', 2, 'Window Seating', 'reserved'),
      table('k3', 'M1', 4, 'Main Dining', 'occupied'),
      table('k4', 'M2', 4, 'Main Dining'),
      table('k5', 'M3', 6, 'Main Dining', 'reserved'),
      table('k6', 'M4', 2, 'Main Dining'),
      table('k7', 'B1', 4, 'Bar & Lounge'),
      table('k8', 'B2', 2, 'Bar & Lounge', 'occupied'),
      table('k9', 'F1', 4, 'Fish Fry Overflow'),
      table('k10', 'F2', 6, 'Fish Fry Overflow'),
    ],
    menu: krollsMenu,
  },
  {
    id: 'ven_hinterland',
    slug: "bay-beach-brewhouse",
    name: "Bay Beach Brewhouse",
    address: "Demo address 2, Green Bay, WI",
    city: 'Green Bay, WI',
    tagline: "Craft brews, wood-fired fare, lively game-day atmosphere",
    description: "Craft beer and wood-fired plates with a lively game-day room and a relaxed brewery dining pace.",
    isDemo: true,
    phone: '(920) 555-0188',
    badges: ['packers-gameday', 'friday-fish-fry'],
    hours: hours({
      0: ['11:00', '21:00'],
      1: ['11:00', '21:00'],
      2: ['11:00', '21:00'],
      3: ['11:00', '21:00'],
      4: ['11:00', '22:00'],
      5: ['11:00', '23:00'],
      6: ['11:00', '23:00'],
    }),
    maxCoversPerSlot: 36,
    packersGameDayMode: true,
    fridayFishFryMode: true,
    tables: [
      table('h1', 'L1', 4, 'Window Seating', 'occupied'),
      table('h2', 'L2', 4, 'Window Seating', 'reserved'),
      table('h3', 'L3', 2, 'Window Seating'),
      table('h4', 'M1', 4, 'Main Dining', 'occupied'),
      table('h5', 'M2', 6, 'Main Dining'),
      table('h6', 'M3', 4, 'Main Dining'),
      table('h7', 'B1', 4, 'Bar & Lounge', 'occupied'),
      table('h8', 'B2', 2, 'Bar & Lounge'),
      table('h9', 'F1', 6, 'Fish Fry Overflow'),
      table('h10', 'F2', 4, 'Fish Fry Overflow'),
    ],
    menu: hinterlandMenu,
  },
  {
    id: 'ven_cantina',
    slug: "fox-river-lantern-cantina",
    name: "Fox River Lantern Cantina",
    address: "Demo address 3, Green Bay, WI",
    city: 'Green Bay, WI',
    tagline: "Lively game-day cantina & patio",
    description: "A high-energy cantina with patio seating, game-day packages, and a Friday fish fry with a little heat.",
    isDemo: true,
    phone: '(920) 555-0164',
    badges: ['packers-gameday', 'friday-fish-fry'],
    hours: hours({
      0: ['11:00', '21:00'],
      1: 'closed',
      2: ['11:00', '22:00'],
      3: ['11:00', '22:00'],
      4: ['11:00', '22:00'],
      5: ['11:00', '23:00'],
      6: ['11:00', '23:00'],
    }),
    maxCoversPerSlot: 32,
    packersGameDayMode: true,
    fridayFishFryMode: false,
    tables: [
      table('c1', 'P1', 4, 'Window Seating', 'occupied'),
      table('c2', 'P2', 4, 'Window Seating'),
      table('c3', 'M1', 4, 'Main Dining', 'reserved'),
      table('c4', 'M2', 6, 'Main Dining'),
      table('c5', 'M3', 2, 'Main Dining', 'occupied'),
      table('c6', 'B1', 4, 'Bar & Lounge'),
      table('c7', 'B2', 4, 'Bar & Lounge', 'occupied'),
      table('c8', 'F1', 6, 'Fish Fry Overflow'),
    ],
    menu: cantinaMenu,
  },
  {
    id: 'ven_sardine',
    slug: "marbled-perch-tavern",
    name: "The Marbled Perch Tavern",
    address: "Demo address 4, Green Bay, WI",
    city: 'Green Bay, WI',
    tagline: "Downtown tavern & late-night favorites",
    description: "A downtown Green Bay tavern for butter burgers, Friday fish fry, and a late kitchen after the show or the game.",
    isDemo: true,
    phone: '(920) 555-0119',
    badges: ['friday-fish-fry'],
    hours: hours({
      0: ['11:00', '22:00'],
      1: ['11:00', '22:00'],
      2: ['11:00', '22:00'],
      3: ['11:00', '22:00'],
      4: ['11:00', '23:00'],
      5: ['11:00', '00:00'],
      6: ['11:00', '00:00'],
    }),
    maxCoversPerSlot: 24,
    packersGameDayMode: false,
    fridayFishFryMode: true,
    tables: [
      table('s1', 'W1', 2, 'Window Seating'),
      table('s2', 'M1', 4, 'Main Dining', 'occupied'),
      table('s3', 'M2', 4, 'Main Dining'),
      table('s4', 'M3', 2, 'Main Dining', 'reserved'),
      table('s5', 'B1', 4, 'Bar & Lounge', 'occupied'),
      table('s6', 'B2', 2, 'Bar & Lounge'),
      table('s7', 'F1', 4, 'Fish Fry Overflow'),
      table('s8', 'F2', 4, 'Fish Fry Overflow'),
    ],
    menu: sardineMenu,
  },
  {
    id: 'ven_deadhead',
    isDemo: true,
    demoLabel: 'Private demo — not open to the public. Bookings are for practice only.',
    slug: 'dead-head-bar-grill',
    name: 'Dead Head Bar & Grill',
    address: 'Green Bay, WI',
    city: 'Green Bay, WI',
    tagline: 'Cozy neighborhood hangout & live-show partner',
    description:
      'A neighborhood bar and grill with live music nights, easygoing hospitality, and a Friday fish fry worth the short wait.',
    phone: '(920) 555-0177',
    badges: ['friday-fish-fry'],
    hours: hours({
      0: ['12:00', '21:00'],
      1: 'closed',
      2: ['16:00', '22:00'],
      3: ['16:00', '22:00'],
      4: ['16:00', '22:00'],
      5: ['11:00', '23:00'],
      6: ['11:00', '23:00'],
    }),
    maxCoversPerSlot: 20,
    packersGameDayMode: false,
    fridayFishFryMode: false,
    tables: [
      table('d1', 'W1', 2, 'Window Seating'),
      table('d2', 'M1', 4, 'Main Dining', 'occupied'),
      table('d3', 'M2', 4, 'Main Dining'),
      table('d4', 'M3', 6, 'Main Dining'),
      table('d5', 'B1', 4, 'Bar & Lounge', 'reserved'),
      table('d6', 'B2', 2, 'Bar & Lounge'),
      table('d7', 'F1', 4, 'Fish Fry Overflow'),
    ],
    menu: deadHeadMenu,
  },
]

export const VENUES: Venue[] = RAW_VENUES.map((venue) => ({
  ...venue,
  hostPin: '',
  sections: [...DEFAULT_SECTIONS],
  blackouts: [],
  featuredMenu: defaultFeaturedMenu(venue.slug),
}))

function minutesAgo(mins: number): string {
  return new Date(Date.now() - mins * 60000).toISOString()
}

export function createSeedState(): AppState {
  const today = todayISO()
  const tomorrow = addDaysISO(1)

  return {
    version: 1,
    venues: structuredClone(VENUES).map((venue) =>
      venue.slug === 'golden-curd-supper-club'
        ? {
            ...venue,
            blackouts: [
              {
                id: 'blk_krolls_nye',
                date: addDaysISO(7),
                allDay: true,
                startTime: '00:00',
                endTime: '23:59',
                reason: 'Private Party Buyout',
              },
            ],
          }
        : venue,
    ),
    reservations: [
      {
        id: 'res_1',
        code: 'DE-DEMO1',
        venueId: 'ven_krolls',
        guestName: 'Avery Lang',
        partySize: 4,
        date: today,
        time: '17:30',
        notes: 'Friday Fish Fry',
        phone: '(920) 555-0101',
        email: 'avery@example.com',
        status: 'confirmed',
        tableId: 'k5',
        createdAt: minutesAgo(180),
      },
      {
        id: 'res_2',
        code: 'DE-DEMO2',
        venueId: 'ven_krolls',
        guestName: 'Sam Ortega',
        partySize: 2,
        date: today,
        time: '18:00',
        notes: 'Window Seat',
        phone: '(920) 555-0102',
        email: '',
        status: 'seated',
        tableId: 'k1',
        createdAt: minutesAgo(90),
      },
      {
        id: 'res_3',
        code: 'DE-DEMO4',
        venueId: 'ven_hinterland',
        guestName: 'Jordan Hale',
        partySize: 6,
        date: today,
        time: '18:30',
        notes: 'Game Day',
        phone: '(920) 555-0103',
        email: 'jordan@example.com',
        status: 'pending',
        createdAt: minutesAgo(40),
      },
      {
        id: 'res_4',
        code: 'DE-DEMO5',
        venueId: 'ven_hinterland',
        guestName: 'Priya Shah',
        partySize: 2,
        date: today,
        time: '19:00',
        notes: 'Anniversary',
        phone: '(920) 555-0104',
        email: 'priya@example.com',
        status: 'confirmed',
        tableId: 'h2',
        createdAt: minutesAgo(220),
      },
      {
        id: 'res_5',
        code: 'DE-CANT1',
        venueId: 'ven_cantina',
        guestName: 'Chris Nguyen',
        partySize: 4,
        date: today,
        time: '17:00',
        notes: 'Game Day',
        phone: '(920) 555-0105',
        email: '',
        status: 'confirmed',
        tableId: 'c3',
        createdAt: minutesAgo(300),
      },
      {
        id: 'res_6',
        code: 'DE-DEMO7',
        venueId: 'ven_sardine',
        guestName: 'Morgan Ellis',
        partySize: 2,
        date: today,
        time: '20:00',
        notes: 'Friday Fish Fry',
        phone: '(920) 555-0106',
        email: '',
        status: 'pending',
        createdAt: minutesAgo(25),
      },
      {
        id: 'res_7',
        code: 'DE-DEAD1',
        venueId: 'ven_deadhead',
        guestName: 'Riley Brooks',
        partySize: 3,
        date: tomorrow,
        time: '18:00',
        notes: 'Window Seat',
        phone: '(920) 555-0107',
        email: 'riley@example.com',
        status: 'confirmed',
        createdAt: minutesAgo(500),
      },
      {
        id: 'res_8',
        code: 'DE-DEMO3',
        venueId: 'ven_krolls',
        guestName: 'Taylor Kim',
        partySize: 2,
        date: today,
        time: '16:30',
        notes: '',
        phone: '(920) 555-0108',
        email: '',
        status: 'no-show',
        createdAt: minutesAgo(400),
      },
      {
        id: 'res_9',
        code: 'DE-DEMO6',
        venueId: 'ven_hinterland',
        guestName: 'Casey Bloom',
        partySize: 4,
        date: today,
        time: '16:00',
        notes: '',
        phone: '(920) 555-0109',
        email: '',
        status: 'completed',
        createdAt: minutesAgo(480),
      },
    ],
    waitlist: [
      {
        id: 'wl_1',
        venueId: 'ven_krolls',
        guestName: 'Jamie Cole',
        partySize: 3,
        phone: '(920) 555-0201',
        email: '',
        tags: ['Friday Fish Fry'],
        status: 'waiting',
        joinedAt: minutesAgo(18),
      },
      {
        id: 'wl_2',
        venueId: 'ven_krolls',
        guestName: 'Morgan & Lee',
        partySize: 2,
        phone: '(920) 555-0202',
        email: 'morganlee@example.com',
        tags: ['Window Seat'],
        status: 'waiting',
        joinedAt: minutesAgo(9),
      },
      {
        id: 'wl_3',
        venueId: 'ven_hinterland',
        guestName: 'The Bennett Party',
        partySize: 5,
        phone: '(920) 555-0203',
        email: '',
        tags: ['Game Day Package'],
        status: 'notified',
        joinedAt: minutesAgo(27),
        notifiedAt: minutesAgo(3),
      },
      {
        id: 'wl_4',
        venueId: 'ven_cantina',
        guestName: 'Alex Rivera',
        partySize: 4,
        phone: '(920) 555-0204',
        email: '',
        tags: ['Game Day Package', 'Friday Fish Fry'],
        status: 'waiting',
        joinedAt: minutesAgo(12),
      },
      {
        id: 'wl_5',
        venueId: 'ven_sardine',
        guestName: 'Quinn Patel',
        partySize: 2,
        phone: '(920) 555-0205',
        email: '',
        tags: ['Friday Fish Fry'],
        status: 'waiting',
        joinedAt: minutesAgo(6),
      },
    ],
  }
}
