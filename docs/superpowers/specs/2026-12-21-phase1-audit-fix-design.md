# Phase 1 Audit & Fix Design

**Date:** 2026-12-21
**Status:** Approved

## Intent
Harden the existing product → storefront → checkout → order → stock chain without rebuilding what already works. The store owner gets a safer stock workflow, smarter search, an order workspace with private notes/print, and a phone-based fraud history signal that never auto-blocks a customer.

## Existing state (audit)
- Checkout RPC already uses server-side prices, row locks, atomic stock decrement, coupon reservation and rate limiting.
- Orders have status changes and an admin activity-log trigger.
- Abandoned carts, customers, coupons, stock alerts and staff RBAC already exist.
- Gaps: basic substring search only; admin stock edit is a plain non-atomic update with no movement history; order detail has no internal note/edit/print; no phone-based fraud history or verification flag.

## Scope (this phase)
1. **Smart search** — normalize search terms in the storefront RPC: case/whitespace normalization, Bengali↔English synonym map, common typo aliases, and token-based matching. Search results still link directly to product pages.
2. **Stock safety** — new `stock_movements` table and `adjust_product_stock` RPC using `FOR UPDATE`, non-negative guard, movement record, and admin UI switched to that RPC.
3. **Order workspace** — `order_internal_notes` table (admin/staff only), note UI inside each order row, basic order edit (address, item quantity, courier fields), and a print-friendly invoice view.
4. **Fraud history** — `needs_verification` flag on orders; admin panel shows previous delivered/cancelled/returned counts for the same phone and lets staff set the verification flag. No automatic blocking.

## Non-goals
- Telegram, Facebook Pixel, landing pages/banners, reviews, profit/loss, custom statuses, Pathao/RedX, general notification rules.
- No change to published customer copy, prices, or the working checkout RPC signature.
- No automatic customer blocking from fraud signals.

## Constraints
- SQL migrations are added to the repo; the owner runs them in Supabase. The agent does not access the live database.
- RLS: internal notes and verification flag readable/writable only by admin roles (`has_admin_permission` / `is_main_admin` patterns already used in repo).
- Existing activity-log triggers must keep recording order changes.
- Tests: contract tests first, then code; browser checks for note/print/fraud UI states.

## Approach
Extend in place: new migration files plus narrow JS/HTML/CSS additions. Prefer reusing existing RPCs, order rows and audit log over new screens. This is lower risk than a rewrite and preserves all merged work.
