# Phase 1 Audit & Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Harden storefront search, stock adjustment, order workspace and fraud signals while preserving the existing checkout/order flow.

**Architecture:** Add Supabase migrations and extend the existing vanilla JS admin/storefront. No framework change. Build on branch `feat/phase1-audit-fix` from `origin/main`.

**Tech Stack:** SQL migrations, HTML, CSS, vanilla JS, Node contract tests.

**Spec:** `docs/superpowers/specs/2026-12-21-phase1-audit-fix-design.md`

## Global Constraints

- Do not change the `place_order` RPC signature or customer-facing order copy.
- Stock must never go negative; concurrent adjustments must serialize with row locks.
- Internal notes and `needs_verification` are admin-only.
- Fraud history must not auto-block customers.
- New migrations are files only; live Supabase application is the owner's step.

## Review Focus

- Smart search must not break existing pagination or category/bike filters.
- Stock RPC must be atomic and record every delta with actor/reference.
- Internal notes must not leak to anon/customers; print view must not expose notes.
- Fraud panel counts must be computed from the same phone across statuses and never trigger automatic rejection.

---

### Task 1: Smart storefront search

**Files:**
- Create: `supabase/migrations/20261221000000_smart_product_search.sql`
- Modify: `tests/checkout-contract-check.cjs` or new `tests/smart-search-contract.cjs`
- Modify: `app.js` only if term normalization is needed client-side

**Interfaces:**
- Consumes: existing `get_storefront_products_page(p_search,...)` RPC.
- Produces: normalized token-based search inside the same RPC.

- [ ] Step 1: Write failing test asserting the migration defines a search normalizer, synonym map and token matching, and keeps the pagination function signature.
- [ ] Step 2: Run test and confirm expected failure.
- [ ] Step 3: Add migration recreating `get_storefront_products_page` with normalized search: lowercase/trim, Bengali↔English synonyms, common typo aliases, token-wise `strpos` over name/category/compatibility/description.
- [ ] Step 4: Run contract tests and `git diff --check`; all pass.
- [ ] Step 5: Commit.

### Task 2: Atomic stock adjustment

**Files:**
- Create: `supabase/migrations/20261221001000_stock_movements.sql`
- Modify: `admin.js` — `adjustStock()` uses the RPC
- Test: `tests/stock-safety-contract.cjs`

**Interfaces:**
- Consumes: `products.stock`, admin auth.
- Produces: `stock_movements` table + `adjust_product_stock(p_product_id,p_delta,p_reason,p_reference)` RPC.

- [ ] Step 1: Write failing test for table/RPC, negative-stock guard, RLS, and admin.js RPC call.
- [ ] Step 2: Verify RED.
- [ ] Step 3: Add migration and switch `adjustStock()` to the RPC.
- [ ] Step 4: Run tests and syntax check.
- [ ] Step 5: Commit.

### Task 3: Order workspace

**Files:**
- Create: `supabase/migrations/20261221002000_order_workspace.sql`
- Modify: `admin.js` — note textarea/save, basic edit, print button
- Modify: `admin.css` — workspace styling
- Test: `tests/order-workspace-contract.cjs`

**Interfaces:**
- Consumes: existing `orders`, `order_items`, activity log.
- Produces: `order_internal_notes` table (admin-only) and UI in order detail area.

- [ ] Step 1: Write failing test for RLS table, note UI markers, print handler, and audit-log preservation.
- [ ] Step 2: Verify RED.
- [ ] Step 3: Add migration and UI/JS/CSS.
- [ ] Step 4: Verify in browser with a synthetic order row; notes save, print opens clean invoice, no notes in print.
- [ ] Step 5: Commit.

### Task 4: Fraud history panel

**Files:**
- Create: `supabase/migrations/20261221003000_order_verification_flag.sql`
- Modify: `admin.js` — phone-based history panel and flag toggle
- Modify: `admin.css`
- Test: `tests/fraud-history-contract.cjs`

**Interfaces:**
- Consumes: loaded `orders` array in admin.
- Produces: `needs_verification` column + admin-only toggle; counts by phone.

- [ ] Step 1: Write failing test for column, RLS/permission, no auto-block, and UI markers.
- [ ] Step 2: Verify RED.
- [ ] Step 3: Add migration and UI/JS/CSS.
- [ ] Step 4: Verify browser state and run all contracts.
- [ ] Step 5: Commit.

## Closing Verification

- Run all relevant contract tests; fresh review; fix Critical/Important findings test-first.
- Push branch and open PR against `main`.
- Report that migrations must be applied in Supabase by the owner.
