# DineEase

**Simple Online Reservations & Live Waitlist for Your Restaurant**

Powered by Real Wisconsin Website Design • Green Bay, WI

DineEase is a lean, mobile-first Progressive Web App for restaurants and cafes. Guests can book a table or join a live waitlist. Hosts get a PIN-protected dashboard with phone bookings, walk-ins, one-tap SMS/Call ready links, an editable floor plan, blackout dates, waitlist tools, menu and hours, and a printable table QR kit.

There is **no monthly fee** and **no MySQL database**. The Community Edition runs as a static site with browser storage, and the same build can use a tiny PHP 8.0+ JSON API on ordinary shared hosting such as 20i.

## Features

- Online reservations with 30-minute seating slots and confirmation codes
- Walk-in waitlist with live queue position and wait estimates
- 4-digit Host Stand PIN for each venue
- Phone bookings, walk-ins, and one-tap SMS/Call guest links
- Editable floor plan, table sections, and blackout dates
- Menu, hours, Busy Game Day Mode, and Friday Fish Fry Mode
- Featured Menu photo cards with hover, tap, and keyboard preview
- Optional dietary badges on featured dishes, plus an Easy Read larger-text high-contrast toggle
- Printable table QR kit and host-stand poster
- Free restaurant signup form with business owner and project manager contacts
- Owner Admin panel for incoming signups, venue setup, featured menu photos, and guest/host URLs
- Zero-setup PHP + JSON backend, with automatic `localStorage` fallback when PHP is not running

## A Friendly Request (Not a License Condition)

If you use or share DineEase, we kindly ask that you keep [The Socrates Challenge](https://knowthyselfgame.com/) "Play While You Wait" features, because that's how DineEase stays free. This is a request only, not a license condition. The MIT License governs your use of DineEase.

These features include:

1. Booking confirmation card: **Waiting for your table? Play The Socrates Challenge!** linking to [https://knowthyselfgame.com/](https://knowthyselfgame.com/)
2. Live waitlist tracker card with the same invitation
3. Footer note with the play link and the show Discord ([https://discord.gg/S2f7k3ZvG8](https://discord.gg/S2f7k3ZvG8))
4. Printable table card and host-stand poster with both the venue QR and the Socrates Challenge QR

## Demo venues

The app ships with fictional Green Bay-inspired demo venues, menus, reservations, and waitlist parties so you can try every screen immediately. These demo venues are not real public restaurants, and bookings made with them are for practice only:

- Golden Curd Supper Club
- Bay Beach Brewhouse
- Fox River Lantern Cantina
- The Marbled Perch Tavern
- Dead Head Bar & Grill

Sample guest names and contact details are fictional demo data. Demo venues start without a shipped host PIN. Set or reset a venue's 4-digit host PIN in Owner Admin, then change it later in Menu & Hours.

## 5-minute 20i / PHP shared-hosting install

1. **Build the app**

   ```bash
   npm install
   npm run build
   ```

2. **Upload the contents of `dist/`** into the site document root. For `https://dineease.realwis.com/`, that document root is `/`, so the Vite base path and `.htaccess` both use `/`. Keep these together:

   - `index.html` and `assets/`
   - `.htaccess`
   - `api/state.php`
   - `api/signup.php`
   - `api/store/.htaccess`
   - `api/store/load-owner-config.php`
   - `api/store/owner-config.example.php`
   - `api/store/seed-state.json`

3. **Make the store folder writable** so PHP can save `api/store/dineease-state.json` and `api/store/signups.json`:

   ```bash
   chmod 755 api/store
   ```

4. Open the site over HTTPS. DineEase auto-detects `/api/state.php`. If PHP is available, reservations, waitlist entries, floor-plan layout, blackout dates, and the host PIN are shared across devices. If PHP is not available, the app keeps working with `localStorage` in each browser.

The PHP API keeps guest names, phone numbers, emails, confirmation codes, and host PINs off the public snapshot. Host dashboards send the saved Host Stand PIN in the `X-Host-Pin` header before they load or save the full book. Guest booking and waitlist posts include a honeypot field and per-IP rate limiting.

Root `.htaccess` redirects HTTP to HTTPS, sends clean URLs such as `/venue/golden-curd-supper-club` back to the single-page app, and leaves `/api/` plus real files alone. `api/store/.htaccess` denies direct web access to the JSON store.

### Free restaurant signup and Owner Admin

Restaurants can request DineEase from **Get DineEase Free for Your Restaurant** (`/signup`). The form collects:

1. **Business Owner:** name, phone, and email (required)
2. **Project Manager / Point of Contact:** name, phone, and email, or **Same as Business Owner**
3. **Optional Website or Facebook Page URL:** `myrestaurant.com` is saved as `https://myrestaurant.com`. Only `http://` and `https://` URLs are accepted.
4. **Optional public-info permission:** a checkbox lets the restaurant allow DineEase to use the public address, phone, and hours from that page. The live site does **not** scrape the URL automatically; a person reviews the signup first.
5. **No website? Fill in these quick blanks instead (all optional):** street address, public restaurant phone, typical hours, and food style / vibe.

`api/signup.php` saves each request to `api/store/signups.json`, rate-limits repeat posts, and emails both contacts plus the optional listing details to the notify address in `api/store/owner-config.php`. If PHP is not running, the same signup is kept in the browser with `localStorage`. The PHP files stay compatible with PHP 8.0.30.

Open **Owner Admin** in the footer (`/admin`). On PHP hosting, `/admin` sends the entered code to `api/signup.php` in the `X-Owner-Key` header and unlocks only when the server returns success. Incoming signup cards show both contacts with tap-to-call and email links, the clickable website or Facebook URL, a badge for public-info permission, and any typed street address, restaurant phone, hours, and cuisine. **Approve & Prefill Venue** copies the restaurant name, city/state, table count, street address, restaurant phone, hours, and cuisine into **+ Add New Venue**. Adding or removing a venue on PHP hosting requires the owner key; each venue’s Host Stand PIN still protects that venue’s dashboard.

Each venue page includes a **Featured Menu**. Hover or keyboard-focus a dish to preview its photo card, or tap/click to pin the card open. Escape closes the preview. Optional dietary tags such as `GF`, `Vegetarian`, `Spicy`, and `Local Favorite` appear as readable badges. Owner Admin can add, edit, or remove featured dishes, including local `/menu/...` photos, `https://` image URLs, and dietary tags. Demo dish photos ship in `public/menu/`.

The header **Easy Read** button turns on larger text and higher contrast across the app. The choice is saved in that browser’s `localStorage`. Easy Read stays readable in bright rooms and, when the device prefers a dark appearance, switches to a dark high-contrast palette that is easier on the eyes in a dim supper club.

Keep the owner code and notification inbox out of Git and out of the browser bundle. Copy `api/store/owner-config.example.php` to `api/store/owner-config.php` on the server and set:

```php
<?php
$OWNER_CODE = 'choose-a-private-owner-code';
$NOTIFY_EMAIL = 'owner@example.com';
```

`api/signup.php` and `api/state.php` load that file when it exists. Until it exists, the public fallbacks are `CHANGE-ME-BEFORE-LIVE` and `owner@example.com`, and Owner Admin requests are refused with a message to create `api/store/owner-config.php`. `owner-config.php` is gitignored. Direct web access to `api/store/` is denied by `.htaccess`.

When PHP is not running, `/admin` uses a browser-local demo passphrase stored only in that browser’s `localStorage`.

### Host PIN on PHP hosting

Each venue dashboard asks for its 4-digit host PIN. If a venue has no PIN yet, the first host visit creates one. Change the PIN in Menu & Hours after unlocking. The PHP API checks that PIN before returning guest details or accepting host edits. New venues must be created with a 4-digit PIN.

## Local development

```bash
npm install
npm run dev
```

Then open the URL Vite prints. Use **Host Dashboard** to approve reservations, toggle Busy Game Day Mode or Friday Fish Fry Mode, seat waitlist parties, and print the QR kit.

```bash
npm run build
npm run preview
```

Local Vite preview does not execute PHP, so DineEase falls back to `localStorage`.

## Stack

React, Vite, Tailwind CSS, and optional PHP 8.0+ with no database.

## License

This project is MIT licensed. See [LICENSE](LICENSE).
