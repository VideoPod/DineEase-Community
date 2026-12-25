# DineEase

**Simple Online Reservations & Live Waitlist for Your Restaurant**

Powered by Real Wisconsin Website Design • Green Bay, WI

DineEase is a lean, mobile-first Progressive Web App for restaurants and cafes. Guests can book a table or join a live waitlist. Hosts get a PIN-protected dashboard with phone bookings, walk-ins, one-tap SMS/Call ready links, an editable floor plan, blackout dates, waitlist tools, menu and hours, and a printable table QR kit.

There is **no monthly fee** and **no MySQL database**. The Community Edition runs as a static site with browser storage, and the same build can use a tiny PHP 8+ JSON API on ordinary shared hosting such as 20i.

## Features

- Online reservations with 30-minute seating slots and confirmation codes
- Walk-in waitlist with live queue position and wait estimates
- 4-digit Host Stand PIN (demo default `1234`)
- Phone bookings, walk-ins, and one-tap SMS/Call guest links
- Editable floor plan, table sections, and blackout dates
- Menu, hours, Packers Game Day Mode, and Friday Fish Fry Mode
- Printable table QR kit and host-stand poster
- Zero-setup PHP + JSON backend, with automatic `localStorage` fallback when PHP is not running

## Community Edition & The Socrates Challenge™

DineEase is free to use and host as long as the built-in **The Socrates Challenge™** “Play While You Wait” guest experience stays intact:

1. Booking confirmation card: **Waiting for your table? Play The Socrates Challenge!** linking to [https://knowthyselfgame.com/](https://knowthyselfgame.com/)
2. Live waitlist tracker card with the same invitation
3. Footer note with the play link and the show Discord ([https://discord.gg/S2f7k3ZvG8](https://discord.gg/S2f7k3ZvG8))
4. Printable table card and host-stand poster with both the venue QR and the Socrates Challenge QR

See [LICENSE](LICENSE) for the MIT license from Jim Murphy / Real Wisconsin Website Design.

## Demo venues

The app ships with Green Bay sample venues, menus, reservations, and waitlist parties so you can try every screen immediately:

- Kroll's East
- Hinterland Brewery
- Cheesehead Cantina
- The Sardine Can
- Dead Head Bar & Grill

Sample guest names and contact details are fictional demo data. Demo venues use host PIN `1234`.

## 5-minute 20i / PHP shared-hosting install

1. **Build the app**

   ```bash
   npm install
   npm run build
   ```

2. **Upload the contents of `dist/`** into `public_html` on 20i (or the site root on another PHP host). Keep these together:

   - `index.html` and `assets/`
   - `.htaccess`
   - `api/state.php`
   - `api/store/.htaccess`

3. **Make the store folder writable** so PHP can save `api/store/dineease-state.json`:

   ```bash
   chmod 755 api/store
   ```

4. Open the site over HTTPS. DineEase auto-detects `/api/state.php`. If PHP is available, reservations, waitlist entries, floor-plan layout, blackout dates, and the host PIN are shared across devices. If PHP is not available, the app keeps working with `localStorage` in each browser.

The PHP API keeps guest names, phone numbers, emails, confirmation codes, and host PINs off the public snapshot. Host dashboards send the saved Host Stand PIN in the `X-Host-Pin` header before they load or save the full book. Guest booking and waitlist posts include a honeypot field and per-IP rate limiting.

Root `.htaccess` redirects HTTP to HTTPS, sends clean URLs such as `/venue/krolls-east` back to the single-page app, and leaves `/api/` plus real files alone. `api/store/.htaccess` denies direct web access to the JSON store.

### Host PIN on PHP hosting

Each venue dashboard asks for its 4-digit host PIN (demo default `1234`). Change the PIN in Menu & Hours after unlocking. The PHP API checks that PIN before returning guest details or accepting host edits.

## Local development

```bash
npm install
npm run dev
```

Then open the URL Vite prints. Use **Host Dashboard** to approve reservations, toggle Packers Game Day Mode or Friday Fish Fry Mode, seat waitlist parties, and print the QR kit.

```bash
npm run build
npm run preview
```

Local Vite preview does not execute PHP, so DineEase falls back to `localStorage`.

## Stack

React, Vite, Tailwind CSS, and optional PHP 8+ with no database.
