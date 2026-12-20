# Full Product Image Display Design

**Date:** 2026-12-20
**Status:** Approved

## Intent
Home-page product photos must never be cropped or hidden. When a store owner uploads tall or oddly shaped photos, the card should grow so the complete image is visible without tapping; tapping may still open the full-size viewer.

## What was found
Product cards use a fixed image area with many later `!important` height overrides (desktop 300px, mobile ~230px / ~190px / clamp ~132–156px). The image is already forced to `object-fit: contain`, so the photo is fitted into that short box, leaving much of it unseen or tiny. There is no theme token for image height or fit — only `cards.imageRadius`.

## Approach (selected)
Add an **Auto + maximum-height** theme setting:

- Product image areas grow with the image's natural aspect ratio (`height:auto`, `aspect-ratio:auto`, `object-fit:contain`).
- A new theme field `cards.imageMaxHeight` (default 480px, clamp 240–640px) caps the growth; taller images scale down inside the cap but are never cropped.
- A slider in Theme Studio → Cards controls the maximum height in plain pixels.
- Existing `cards.imageRadius` is unchanged; click-to-zoom viewer is unchanged.

## Goals
- No cropping of home product images in dark/light or custom themes.
- Setting is part of the published theme, so it reaches customer pages only after Publish.
- Old themes without the new field degrade to 480px; no JSON migration.
- Mobile keeps two-column cards; taller images simply make rows taller.

## Non-goals
- No `cover`/crop mode (owner chose "always full image").
- No change to product detail gallery, cart thumbnails, or category images.
- No change to uploaded image files or storage.

## Constraints
- Must override the existing fixed-height `!important` rules from `styles.css`.
- Must publish a CSS variable `--pm-product-image-max-height` through `theme-engine.js`.
- Bengali-first label and helper copy; 44px-friendly slider.
