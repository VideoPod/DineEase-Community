export type TableStatus = 'available' | 'reserved' | 'occupied'
export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'seated'
  | 'completed'
  | 'declined'
  | 'cancelled'
  | 'no-show'
export type WaitlistStatus = 'waiting' | 'notified' | 'seated' | 'cancelled' | 'no-show'
export type VenueBadge = 'packers-gameday' | 'friday-fish-fry'

export type DayHours = {
  day: number
  open: string
  close: string
  closed: boolean
}

export type TableSection = string

export type DiningTable = {
  id: string
  name: string
  seats: number
  section: TableSection
  status: TableStatus
  reservationId?: string
  waitlistId?: string
}

export type MenuItem = {
  id: string
  name: string
  description: string
  price: number
  featured?: boolean
}

export type MenuCategory = {
  id: string
  name: string
  items: MenuItem[]
}

export type FeaturedMenuItem = {
  id: string
  name: string
  price: number
  category: string
  description: string
  imageUrl: string
  tags?: string[]
}

export type Blackout = {
  id: string
  date: string
  allDay: boolean
  startTime: string
  endTime: string
  reason: string
}

export type Venue = {
  isDemo?: boolean
  demoLabel?: string
  id: string
  slug: string
  name: string
  address: string
  city: string
  tagline: string
  description: string
  phone: string
  hoursNote?: string
  badges: VenueBadge[]
  hours: DayHours[]
  maxCoversPerSlot: number
  packersGameDayMode: boolean
  fridayFishFryMode: boolean
  hostPin: string
  pinSet?: boolean
  defaultPinHint?: boolean
  sections: string[]
  blackouts: Blackout[]
  tables: DiningTable[]
  menu: MenuCategory[]
  featuredMenu?: FeaturedMenuItem[]
}

export type Reservation = {
  id: string
  code: string
  venueId: string
  guestName: string
  partySize: number
  date: string
  time: string
  notes: string
  phone: string
  email: string
  status: ReservationStatus
  tableId?: string
  createdAt: string
}

export type WaitlistEntry = {
  id: string
  venueId: string
  guestName: string
  partySize: number
  phone: string
  email: string
  tags: string[]
  notes?: string
  status: WaitlistStatus
  joinedAt: string
  notifiedAt?: string
}

export type AppState = {
  version: number
  venues: Venue[]
  reservations: Reservation[]
  waitlist: WaitlistEntry[]
}

export type PersistenceMode = 'local' | 'php'

export const DEFAULT_SECTIONS = ['Window Seating', 'Main Dining', 'Bar & Lounge', 'Fish Fry Overflow']
