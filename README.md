# G-Cube Infotech — website

Public storefront for refurbished laptops, with a private admin panel. Built to the
*G-Cube Infotech Website Requirements v1.0* and the official brand guidelines.

**Run it on your computer: [LOCAL-SETUP.md](LOCAL-SETUP.md) · Take it live: [LAUNCH.md](LAUNCH.md)**

## What's included

**Public site**: Home, Refurbished Laptops catalogue, About Us, Contact
- Product cards and a floating details overlay. Closing the overlay keeps your scroll position,
  search and filters, and the browser Back button also closes it.
- Search across brand, model, processor, generation, RAM and storage, plus filters with live counts.
  The URL reflects the current search and filters, so links can be shared.
- Catalogue order: featured laptops that are available come first (in the Featured tab's order), then
  every other laptop in the admin's Catalogue order. A featured laptop that sells drops back into the
  regular sequence until it's unfeatured or available again.
- Pagination: 10 laptops per page (set by `PAGE_SIZE` in `src/components/Catalogue.tsx`; keep it at 20 or
  less). Previous / Next and page numbers keep the search and filters, and the page is part of the URL.
- Filters: each filter group shows about four options and scrolls on its own, so long lists don't
  push the other groups down.
- WhatsApp buttons. A product button prefills the product's details; general buttons send a simple
  greeting. All of them use one number, which the admin can change at any time.
- Sold products show a SOLD label and offer "Ask about similar laptops" instead of a purchase enquiry.
- No prices are ever shown publicly. Internal prices are stored in an admin-only sub-document.
- Responsive from 320 px phones to desktop. Includes SEO metadata, a sitemap, robots.txt,
  structured data and a social share image.
- Light and dark mode, toggled from the header (and remembered). The first visit follows the device setting.
- Full-screen image viewer: tap a product photo to enlarge it, then swipe, use the arrow keys, or tap to zoom.
- Home page: a 3-D "G-Cube" in the hero showing the live number of laptops in stock; an endlessly moving
  "Featured laptops" showcase curated by the admin (it falls back to "Latest arrivals" if nothing is
  featured), which pauses on hover, touch or with its Pause button and can be swiped; and a scroll-driven
  "how it works" story.
- Phones get their own layout: a bottom navigation bar with WhatsApp in the middle, list-style product
  cards, filters in a bottom sheet with tap-friendly chips, and a full-screen product sheet with a
  sticky WhatsApp button.
- Contact page shows the business email (mailto link plus a copy button), alongside WhatsApp.
- Design: ink navy (the logo colour), cobalt and signal yellow on an isometric cube-lattice background,
  with Bricolage Grotesque headings and Inter body text. Light ("day") and dark ("night") modes each have
  their own shadows, glows and surfaces. Scroll reveals, spring-physics hover and press effects, and page
  transitions. All of it is pure CSS with no animation library, and it respects the
  "reduce motion" setting. The layout uses the Bootstrap 5 grid (CSS only, about 6 KB).

**Admin panel** (`/admin`)
- Sign-in for the single authorised admin, plus password reset.
- Dashboard: active, sold, product views, WhatsApp enquiry clicks, recently added, most viewed,
  most enquired, and a device split.
- Inventory: tabs for Active, Sold, Drafts, Removed and All, with search and Added / Last updated
  columns (plus sold and removed times). Click a product to open its read-only details page.
  Editing happens only after you press Edit, which is available in the Actions column and on the
  details page.
- Product details page (admin only): images (enlargeable), specifications, internal notes, a timeline
  (added, updated, published, sold and removed times) and a full activity history showing who changed
  what, and when.
- Featured tab: feature or unfeature laptops and drag to set their order on the home page and at the
  top of the catalogue. Up to 15 laptops can be featured at once (the tab shows e.g. 12/15). The limit
  is enforced by the Firestore security rules, not just the admin screens.
- Catalogue order tab: drag (or use the arrow, move-to-top/bottom buttons or keyboard) to set the order
  of the regular, non-featured laptops. The order saves automatically.
- Product form: validation, multiple images (resized to WebP in the browser), primary image,
  reorder, replace, delete, and a "standard model image" label. Images can also be added from a web
  address: the link is checked and previewed first, and the image is copied into Storage when the
  source site allows it (otherwise it's linked and marked "Linked"). Also has internal-only price and notes fields.
- Activity: per-product comparison of views and clicks, and a log of recent views and clicks.
- Settings: WhatsApp number, phone, email, hours and address.

## Architecture

| Part | Choice |
|---|---|
| Frontend | Next.js 16 + TypeScript, **static export** (`out/`) — no server to maintain |
| Hosting | Firebase Hosting (free tier allows commercial use) |
| Data | Cloud Firestore · images in Cloud Storage for Firebase |
| Auth | Firebase Authentication (email/password) + `admins/{uid}` allow-list |
| Analytics | Firestore counters/events for product views & enquiry clicks · GA4 (Firebase Analytics) for visitors & traffic sources |
| Styling | Plain CSS using the official design tokens (`src/app/globals.css`) |

### Data model
```
products/{id}                 category, brand, model, specs{…}, condition, warranty, showWarranty,
                              description, images[], status (draft|published|removed),
                              availability (available|sold), featured, sortOrder, featuredOrder,
                              createdAt, updatedAt, publishedAt, soldAt, removedAt
products/{id}/private/internal  purchasePrice, targetPrice, notes        (admin only)
products/{id}/history/{id}    action, at, by, details              (admin only, append-only)
productStats/{id}             views, enquiryClicks                          (public may only +1)
events/{id}                   type, productId, productName, enquiryType, device, createdAt
settings/public               whatsappNumber, phone, email, businessHours, address
meta/featured                 ids{productId: true}, changed, updatedAt   (admin only; featured index)
admins/{uid}                  admin allow-list (managed in the Firebase console)
```
`meta/featured` lists the featured product IDs. Every change to a product's `featured` flag must
update this index in the same write, and the rules reject an index with more than 15 entries, so the
15-featured limit holds even for requests made outside the admin panel. When upgrading from an earlier
version, deploy the new rules (`npm run deploy:rules`) and open Inventory once as the admin: existing
featured laptops are added to the index automatically.

Publication status and availability are separate fields, so a listing can be published and sold
at the same time. Removing a listing never deletes its analytics.

### Adding a product category later
Add an entry to `src/config/categories.ts` with its spec fields. Each field can be marked
`filter`, `required`, and so on. The admin form, cards, overlay, search, filters, WhatsApp message
and navigation all adapt automatically.

## Brand assets
`public/brand/` contains vector logos traced from the approved master artwork (`LOGO1.png` and
`MAIN LOGO.png`). The SVG files in the brand kit were simplified approximations and don't match
the real Triple-G mark, so the traced versions are used instead. Icons and the share image are
generated with `npm run icons`.

## Local development & testing
See [LOCAL-SETUP.md](LOCAL-SETUP.md). Short version: `npm install`, `npm run deploy:rules` (once),
`npm run dev`. To use emulators with sample data instead (Java 25+):
`npm run emulators`, then `npm run seed:emulator`, then `npm run dev:emulators`.

## Security
`firestore.rules` and `storage.rules` enforce:
- Visitors can read only published products.
- Visitors can add only well-formed, anonymous activity events, and can increase counters by at
  most 1 at a time.
- Only admins can write products, settings or images. Images must be under 5 MB and in an image format.
- Price fields are rejected on public documents.

These rules were tested against the emulators as both an anonymous visitor and a signed-in
non-admin user.
# gcube-infotech
