import { Navigate, useLocation } from 'react-router-dom'
import { useStore } from '../lib/store'
import { LEGACY_VENUE_SLUGS } from './DemoVenue'

export function LegacyVenueRedirect() {
  const location = useLocation()
  const { state } = useStore()
  const match = location.pathname.match(/^\/(venue|host)\/([^/]+)(\/.*)?$/)
  if (!match) return null
  const slug = match[2]
  if (!Object.prototype.hasOwnProperty.call(LEGACY_VENUE_SLUGS, slug)) return null
  if (state.venues.some((venue) => venue.slug === slug)) return null
  const replacement = LEGACY_VENUE_SLUGS[slug]
  if (!state.venues.some((venue) => venue.slug === replacement)) return null
  return <Navigate replace to={{ pathname: '/' + match[1] + '/' + replacement + (match[3] ?? ''), search: location.search, hash: location.hash }} />
}
