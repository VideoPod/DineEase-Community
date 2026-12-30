import type { Venue } from '../types'

const replacements = [
  {
    "id": "ven_krolls",
    "oldSlug": "krolls-east",
    "oldName": "Kroll's East",
    "slug": "golden-curd-supper-club",
    "name": "Golden Curd Supper Club",
    "address": "Demo address 1, Green Bay, WI",
    "tagline": "Iconic butter burgers, cheese curds, Friday perch fish fry",
    "description": "A Green Bay institution for butter burgers, squeaky cheese curds, and a Friday perch fish fry that fills the dining room."
  },
  {
    "id": "ven_hinterland",
    "oldSlug": "hinterland-brewery",
    "oldName": "Hinterland Brewery",
    "slug": "bay-beach-brewhouse",
    "name": "Bay Beach Brewhouse",
    "address": "Demo address 2, Green Bay, WI",
    "tagline": "Titletown craft brews, wood-fired fare, Lambeau game-day atmosphere",
    "description": "Craft beer and wood-fired plates with a lively game-day room and a relaxed brewery dining pace."
  },
  {
    "id": "ven_cantina",
    "oldSlug": "cheesehead-cantina",
    "oldName": "Cheesehead Cantina",
    "slug": "fox-river-lantern-cantina",
    "name": "Fox River Lantern Cantina",
    "address": "Demo address 3, Green Bay, WI",
    "tagline": "Lively game-day cantina & patio",
    "description": "A high-energy cantina with patio seating, game-day packages, and a Friday fish fry with a little heat."
  },
  {
    "id": "ven_sardine",
    "oldSlug": "the-sardine-can",
    "oldName": "The Sardine Can",
    "slug": "marbled-perch-tavern",
    "name": "The Marbled Perch Tavern",
    "address": "Demo address 4, Green Bay, WI",
    "tagline": "Downtown tavern & late-night favorites",
    "description": "A downtown Green Bay tavern for butter burgers, Friday fish fry, and a late kitchen after the show or the game."
  }
]

export function migrateLegacyDemoVenue(venue: Venue): Venue {
  const replacement = replacements.find(
    (item) => item.id === venue.id && item.oldSlug === venue.slug && item.oldName === venue.name,
  )
  if (!replacement) return venue
  const cleanMenuText = (text: string) =>
    text
      .replace('Hinterland take with aged cheddar and brewery sauce.', 'House-style butter burger with aged cheddar and brewery sauce.')
      .replace(/Hinterland(?:'s|’s) butter burger/g, 'House-style butter burger')
      .replace(/Hinterland/g, 'House')
  return {
    ...venue,
    slug: replacement.slug,
    name: replacement.name,
    address: replacement.address,
    description: venue.description.replace(' steps from Lambeau Field,', ',').replace(' near Lambeau with', ' with'),
    isDemo: true,
    menu: venue.menu.map((category) => ({
      ...category,
      items: category.items.map((item) => ({ ...item, description: cleanMenuText(item.description) })),
    })),
    featuredMenu: venue.featuredMenu?.map((item) => ({ ...item, description: cleanMenuText(item.description) })),
  }
}
