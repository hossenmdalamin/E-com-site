# Parts Market — Design System

Refinement of the incumbent identity: dark, racing-inspired storefront
with a neon accent, kept deliberately. Polish preserves the look, copy,
and behavior; it unifies the rules so Admin theme changes apply
everywhere consistently.

## Surfaces & modes

| Surface | Mode | Lead concern |
| --- | --- | --- |
| Home | Persuade | "Find your part" hierarchy, hero → categories → products |
| Product detail | Operate | price/stock/actions scannable, one clear order path |
| Order tracking | Operate | two-field task, result state obvious |
| Admin | Operate | drawer navigation, scannable dashboard & settings |

## Typography

- Body: Hind Siliguri (Bengali-legible). Headings: Rajdhani.
- Both are theme-selectable in Admin → Theme Customization Center.
- Scale is layered: global `--pm-font-scale` × body / heading / button /
  small scales (`--pm-body-scale`, `--pm-heading-scale`,
  `--pm-button-font-scale`, `--pm-small-scale`). Owner sets ranges are
  clamped in `theme-engine.js` to keep text readable.

## Color tokens (published theme → CSS variables)

| Token | Variable | Used for |
| --- | --- | --- |
| Primary | `--pm-primary` (+ hover/pressed/text) | `btn-red`, add-to-cart, product card button, track submit, topline, brand mark |
| Action | `--pm-action` (+ text) | header/search/cart/wishlist/bike-selector/catalogue buttons, mobile bottom-nav active state |
| Success | `--pm-success` (+ text) | product "Order" button |
| Secondary | `--pm-secondary` (+ text) | cart-view, outline/share buttons |
| Accent | `--pm-accent` | hero emphasis, links, focus rings, input focus |
| Surfaces | `--bg`, `--surface`, `--surface2`, `--line` | page, cards/header/drawer, raised surfaces, borders |
| Text | `--white`, `--muted`, `--pm-disabled` | main copy, secondary copy, disabled |

Default palette is Racing Red (dark `#090b0f` ground, red primary,
magenta action). The owner can republish any palette from Admin; code
defaults only apply before first publish.

## Button rules

- **Roles, not one-offs.** Primary ≠ Action ≠ Success ≠ Secondary.
  Changing Primary must move primary-role buttons even where the legacy
  neon stylesheet used `!important`; `theme-customization.css` (loaded
  last) re-asserts the role mapping.
- Size comes from theme: height, horizontal/vertical padding, radius,
  border width, font scale. Product action groups additionally follow
  theme gap, row/column layout, and alignment.
- Hover lifts slightly; active presses down; disabled desaturates.
  Focus-visible uses a 2px accent outline with offset, in both themes.
- Shadows carry a vertical offset and soft blur. Colored halo glows are
  kept subtle (brand neon, calmed in the 2026-12 polish pass): low-alpha
  tinted shadow, no glowing text-shadow.

## Cards & surfaces

- Product/category/benefit tiles share surface + border tokens and the
  theme card radius/shadow/border settings.
- Hover border tints toward primary instead of a one-off hex.
- Images keep reserved space (width/height or intrinsic-size) to avoid
  layout shift while loading.

## Motion

- One duration token (`--pm-motion-speed`) drives transitions; the
  admin motion toggle and `prefers-reduced-motion` both collapse motion.
- Drawer/modal/toast transitions are interruptible: closing mid-open
  reverses from the current position (transform/opacity only).

## Browser surfaces

- Text selection, scrollbar, and focus ring derive from palette tokens
  instead of browser defaults.
- Count badges pair `--white` background with `--bg` text so contrast
  holds in both color modes regardless of the chosen button color.

## Intentional exceptions (documented, not drift)

- Section eyebrows and numbered proof labels (`01/02/03`) are retained:
  they are the incumbent editorial voice of this storefront, and polish
  scope preserves identity and copy.
- Unicode glyph icons (⌂, ⌕, ♡…) are retained incumbent assets;
  replacing the icon set is redesign scope, not polish.
- Primary red with white bold button text relies on the large-text
  contrast threshold; body/small text must meet 4.5:1 on its surface.
- The neon embossed button treatment is the pinned brand aesthetic; it
  is softened, not removed.
