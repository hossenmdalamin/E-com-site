# Parts Market — Product Context

Parts Market is a Bangladesh-based e-commerce storefront for motorcycle
parts and accessories (Bengali-first, mobile-first), plus an admin console
the store owner uses to run the shop.

## Who uses it

- **Customers (storefront):** riders looking for parts/accessories for a
  specific bike model. They arrive mostly on phones, browse in Bengali,
  and expect to find a part, check its price/stock, and order quickly
  (cart/checkout or WhatsApp/call contact).
- **Store owner / admin:** manages products, categories, bike models,
  orders, customers, coupons, reports, store settings, and the published
  website theme from `admin.html`.

## Core customer jobs

1. Find parts by search, category, or bike model fitment.
2. Open a product, see photos, price/variants, and stock clearly.
3. Order: add to cart / order now / view cart, then checkout.
4. Track an existing order with order ID + phone number (`track.html`).
5. Contact the store (WhatsApp, Messenger, phone).

## Core admin jobs

1. Maintain catalogue (products, variants, categories, bike models).
2. Process orders and review sales/stock insights.
3. Change store identity (name, logo, social links, news ticker).
4. Customize and **publish** the public theme: colors, button size/layout,
   text sizes, cards, and motion — with a live preview before publishing.
   Publishing writes to the `store_theme_public` table; the storefront
   applies it via `theme-engine.js`.

## Modes (per surface)

- **Home (`index.html`) — Persuade:** the visitor decides and acts;
  hierarchy leads to catalogue and products.
- **Product (`product.html`) & Track (`track.html`) — Operate:** complete
  a task (order, track); scanability and clear states lead.
- **Admin (`admin.html`) — Operate:** complete management tasks;
  consistency and findability lead over decoration.

## Constraints

- Bengali copy is primary; English is used for short brand/label terms.
- Must work and stay readable in dark, light, and system color modes.
- Tap targets stay finger-friendly (44px guidance from theme button
  controls, safe-area insets on mobile chrome).
- Every visual token that the owner can change lives in the published
  theme (`theme-engine.js` variables). Hardcoded colors that bypass the
  theme are defects — they made header buttons ignore theme changes.
- Respect `prefers-reduced-motion` and the admin motion on/off setting.
