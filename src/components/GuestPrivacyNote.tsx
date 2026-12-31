import { Link } from 'react-router-dom'

export function GuestPrivacyNote() {
  return (
    <p className="mt-4 text-sm text-slate-600">
      We use the details you enter only to manage your reservation or waitlist spot. We never sell your personal information.{' '}
      <Link to="/privacy" className="font-semibold text-[#003EF7] underline underline-offset-2">
        Privacy Policy
      </Link>
    </p>
  )
}
