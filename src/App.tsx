import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { useStore } from './lib/store'
import { AdminPage } from './pages/AdminPage'
import { BookPage } from './pages/BookPage'
import { BookingPage } from './pages/BookingPage'
import { HomePage } from './pages/HomePage'
import { KitPage } from './pages/KitPage'
import { HostDashboard } from './pages/HostDashboard'
import { HostHome } from './pages/HostHome'
import { ManagePage, WaitlistLookupPage } from './pages/ManagePage'
import { PrintKit } from './pages/PrintKit'
import { PrivacyPage } from './pages/PrivacyPage'
import { TermsPage } from './pages/TermsPage'
import { SignupPage } from './pages/SignupPage'
import { VenuePage } from './pages/VenuePage'
import { WaitlistJoinPage } from './pages/WaitlistJoinPage'
import { WaitlistTrackPage } from './pages/WaitlistTrackPage'
import { WalkAwayPage } from './pages/WalkAwayPage'

export default function App() {
  const { ready } = useStore()
  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#0F172A] text-white">
        <div className="text-center">
          <p className="text-2xl font-extrabold">DineEase</p>
          <p className="mt-2 text-sm text-slate-300">Setting the tables…</p>
        </div>
      </div>
    )
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/kit" element={<KitPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/walk-away" element={<WalkAwayPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/venue/:slug" element={<VenuePage />} />
        <Route path="/venue/:slug/book" element={<BookPage />} />
        <Route path="/venue/:slug/waitlist" element={<WaitlistJoinPage />} />
        <Route path="/booking/:code" element={<BookingPage />} />
        <Route path="/wait" element={<WaitlistLookupPage />} />
        <Route path="/wait/:id" element={<WaitlistTrackPage />} />
        <Route path="/manage" element={<ManagePage />} />
        <Route path="/host" element={<HostHome />} />
        <Route path="/host/:slug" element={<HostDashboard />} />
        <Route path="/host/:slug/print" element={<PrintKit />} />
      </Route>
    </Routes>
  )
}
