import { Link } from 'react-router-dom'

export function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-bold tracking-wider text-[#003EF7] uppercase">Legal</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#0F172A]">Terms of Service</h1>
        <p className="mt-1 text-sm text-slate-500">
          Effective Date: December 30, 2026 · Real Wisconsin Website Design (Green Bay, WI)
        </p>
      </div>

      <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-sm sm:p-8">
        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">1. Free Service for Participating Restaurants</h2>
          <p className="mt-2">
            DineEase (<strong>dineease.realwis.com</strong>) is operated by{' '}
            <strong>Real Wisconsin Website Design</strong>, a veteran-owned and woman-owned business in Green Bay,
            Wisconsin. DineEase is provided <strong>free of charge</strong> to participating restaurants in exchange for
            promoting{' '}
            <a
              href="https://knowthyselfgame.com/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#003EF7] hover:underline"
            >
              The Socrates Challenge™
            </a>{' '}
            to guests. Participating restaurants may stop using DineEase at any time.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">2. Reservations &amp; Waitlists</h2>
          <p className="mt-2">
            DineEase connects guests with participating restaurants for table requests and live waitlists. Seating
            availability, wait times, hours, menus, and hospitality are managed directly by each restaurant.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">3. Food Allergies &amp; Dietary Notes</h2>
          <p className="mt-2">
            Any allergy or dietary note you type on a booking is passed along to the restaurant as a helpful heads-up,
            not a guarantee. <strong>Guests must always tell restaurant staff directly about food allergies</strong>{' '}
            before ordering.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">4. Demo Restaurants Are Practice Only</h2>
          <p className="mt-2">
            Demo restaurants displayed on DineEase are fictional examples created so visitors and restaurant owners can
            try the software. Bookings and waitlist entries on demo venues are practice only and do not reserve a real
            table.
          </p>
          <p className="mt-3">
            Photo credits: The 10 DineEase demo dish photos and the DineEase brand and sharing images are AI-generated images made with a Google AI image tool (ImageFX / Gemini; exact tool pending confirmation). No real people or real restaurants are pictured.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">5. No Packers or NFL Affiliation</h2>
          <p className="mt-2">
            DineEase is <strong>not affiliated with, endorsed by, or sponsored by</strong> the Green Bay Packers or the
            National Football League (NFL).
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">6. Acceptable Use</h2>
          <p className="mt-2">
            By using DineEase, you agree to provide accurate details, avoid spam or abusive submissions, and never
            attempt to access a restaurant&apos;s Host Dashboard without authorization.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">7. Service Provided &ldquo;As Is&rdquo; &amp; Liability</h2>
          <p className="mt-2">
            DineEase is provided free of charge, <strong>&ldquo;as is&rdquo;</strong> and{' '}
            <strong>&ldquo;as available&rdquo;</strong>, without warranties of any kind. To the fullest extent permitted
            by law, Real Wisconsin Website Design is not liable for any indirect, incidental, or consequential damages,
            downtime, or restaurant service issues arising from use of DineEase.
          </p>
          <p className="mt-3">
            DineEase provides accessibility features such as Easy Read but does not guarantee that any restaurant meets ADA or other accessibility laws.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-[#0F172A]">8. Governing Law &amp; Contact</h2>
          <p className="mt-2">
            These Terms are governed by the laws of the <strong>State of Wisconsin</strong>, without regard to
            conflict-of-law rules. We may update these Terms by posting a new effective date on this page.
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
        <Link to="/privacy" className="font-semibold text-slate-600 hover:underline">
          Privacy Policy
        </Link>
      </div>
    </div>
  )
}
