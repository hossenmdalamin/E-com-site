# Full Product Image Display Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make home product cards grow to show the full uploaded image, with a theme-controlled maximum-height slider.

**Architecture:** Extend the existing theme model (`cards.imageMaxHeight`), publish a CSS variable from `theme-engine.js`, add a Cards-category slider in Theme Studio, and override the legacy fixed-height product-image rules from `styles.css` with auto-height rules. No schema or storage changes.

**Tech Stack:** HTML, CSS, vanilla JS, Node contract tests, browser computed-style checks.

**Spec:** `docs/superpowers/specs/2026-12-20-product-image-full-display-design.md`

## Global Constraints

- Product images use `object-fit: contain` always; never `cover` in this feature.
- Default maximum height is 480px, clamped to 240–640px.
- Old theme JSON without `cards.imageMaxHeight` must still work (default 480).
- Click-to-open full-size viewer and product detail gallery are out of scope.
- Build on branch `feat/product-image-full-display` from `origin/main`.

## Review Focus

- Legacy `!important` height rules must be overridden; verify computed `height:auto` and `object-fit:contain`.
- Custom published themes must set `--pm-product-image-max-height` and update on theme change.
- Mobile two-column grid must not overflow or clip taller images.
- Slider value must round-trip into published theme and survive normalize.

---

### Task 1: Theme model and CSS variable

**Files:**
- Modify: `theme-engine.js` — default `cards.imageMaxHeight`, normalize clamp, publish CSS var.
- Modify: `theme-admin.js` — default theme and normalize include the field.
- Test: new `tests/product-image-display-contract.cjs`

**Interfaces:**
- Consumes: existing `cards` theme object and `applyTheme` property loop.
- Produces: `theme.cards.imageMaxHeight` (240–640) and `--pm-product-image-max-height`.

- [ ] **Step 1: Write failing contract assertions** for the field, clamp, and CSS var in both theme files.
- [ ] **Step 2:** Run test and confirm expected failure.
- [ ] **Step 3:** Add the default, normalization, and CSS variable.
- [ ] **Step 4:** Run test plus theme/live-preview contracts; all pass.
- [ ] **Step 5:** Commit.

### Task 2: Auto-height CSS and slider

**Files:**
- Modify: `styles.css` — final auto-height override using the CSS variable.
- Modify: `theme-customization.css` — themed product-image auto-height rule.
- Modify: `admin.html` — Cards slider markup.
- Modify: `theme-admin.js` — render value, bind slider, preview var.
- Test: `tests/product-image-display-contract.cjs`

**Interfaces:**
- Consumes: `--pm-product-image-max-height` from Task 1.
- Produces: full-image display on home cards and a working slider.

- [ ] **Step 1:** Write failing assertions for slider markup, `themeImageMaxHeight` binding, and auto-height CSS.
- [ ] **Step 2:** Run test and confirm expected failure.
- [ ] **Step 3:** Implement CSS and slider.
- [ ] **Step 4:** Run all theme contracts and verify in browser with a tall test image: full image visible, no overflow at mobile width.
- [ ] **Step 5:** Commit.

## Closing Verification

- Run all relevant contract tests and syntax checks.
- Fresh-context review of the branch; fix Critical/Important findings test-first.
- Push branch and open a PR against `main`.
