import { Link } from 'react-router-dom'

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-bold tracking-wider text-[#003EF7] uppercase">Legal</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#0F172A]">Privacy Policy</h1>
        <p className="mt-1 text-sm text-slate-500">
          Effective Date: December 30, 2026 · Real Wisconsin Website Design (Green Bay, WI)
        </p>
      </div>

      <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-sm sm:p-8">
        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">Who We Are</h2>
          <p className="mt-2">
            DineEase (<strong>dineease.realwis.com</strong>) is operated by{' '}
            <strong>Real Wisconsin Website Design</strong>, a veteran-owned and woman-owned business based in Green Bay,
            Wisconsin.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">Information We Collect</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              <strong>Guest Reservations &amp; Waitlist:</strong> When you book a table or join a waitlist, we collect
              your name, party size, requested date and time, optional phone number, seating preference, and any
              optional notes you enter.
            </li>
            <li>
              <strong>Restaurant Signups:</strong> When a restaurant applies through the Add Your Restaurant form, we
              collect the restaurant name, location, phone, website, owner contact details (name, phone, email),
              optional project manager contact details, and any notes submitted.
            </li>
            <li>
              <strong>Browser Preferences:</strong> Display preferences such as Easy Read mode and local lookup
              convenience data are stored in your browser.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">How Your Information Is Used &amp; Stored</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>
              Reservation and waitlist entries are stored on our 20i web server solely so the participating restaurant
              can manage tables and wait times.
              Guest reservation and waitlist details are automatically deleted 90 days after the visit.
            </li>
            <li>
              Restaurant signup submissions are stored on our server and emailed to Real Wisconsin Website Design so we
              can review and set up the restaurant&apos;s page, and our server sends confirmation and welcome emails to
              the restaurant contact email address provided.
            </li>
            <li>
              <strong>We never sell, rent, or trade your personal information.</strong> DineEase does not run
              third-party advertising trackers.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">Allergy &amp; Dietary Notes</h2>
          <p className="mt-2">
            If you include allergy or dietary notes on a reservation, those notes are passed to the restaurant&apos;s
            host stand. <strong>Guests with food allergies must still tell restaurant staff directly</strong> when
            ordering.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">Demo Restaurants</h2>
          <p className="mt-2">
            Restaurants labeled as demos on DineEase are fictional examples. Any bookings or waitlist entries placed on
            demo restaurants are for practice only and are not real reservations.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">Questions or Removal Requests</h2>
          <p className="mt-2">
            To ask a question or request deletion of your reservation, waitlist, or restaurant signup details, contact
            us:
          </p>
          <p className="mt-3 font-medium text-[#0F172A]">
            Real Wisconsin Website Design · Green Bay, WI
            <br />
            Email:{' '}
            <a className="text-[#003EF7] hover:underline" href="mailto:murph@realwis.com">
              murph@realwis.com
            </a>
            <br />
            Phone:{' '}
            <a className="text-[#003EF7] hover:underline" href="tel:+19207851219">
              (920) 785-1219
            </a>
          </p>
        </section>
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        <Link to="/" className="font-semibold text-[#003EF7] hover:underline">
          ← Back to Discover
        </Link>
        <Link to="/terms" className="font-semibold text-slate-600 hover:underline">
          Terms of Service
        </Link>
      </div>
    </div>
  )
}
