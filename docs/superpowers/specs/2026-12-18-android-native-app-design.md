# Android Native App Design Document

**Date:** 2026-12-18
**Project:** Parts Market — Android Native App
**Status:** Awaiting Approval

---

## 1. Intent & Why

Build a **fully native Android application** (Kotlin + Jetpack Compose) that mirrors all features of the existing Parts Market e-commerce website (https://parts-market.pages.dev/), sharing the same Supabase backend so that data stays in real-time sync between web and app.

**Why native?**
- User explicitly requested "native paddhati" and confirmed "নেটিভ Kotlin".
- Native UI gives true Android feel, better performance, access to platform features (notifications, camera, biometrics).
- Avoids WebView limitations (scroll jank, no offline, no platform integration).

**Why GitHub Actions for APK?**
- Local environment (Termux) lacks Android SDK/JDK; installing them is heavy and unreliable.
- GitHub Actions provides clean, reproducible builds on every push.
- User downloads APK from GitHub Artifacts — no local toolchain needed.

---

## 2. Goals

| Goal | Description |
|------|-------------|
| **Feature parity** | All customer-facing features (browse, search, bike filter, wishlist, cart, checkout, order tracking) + all admin features (product CRUD, bike filter/model management, order management). |
| **Real-time sync** | App reads/writes the same Supabase tables as the website; changes reflect instantly on both. |
| **Native UX** | Jetpack Compose, Material3, smooth animations, offline-friendly caching, push notifications (later). |
| **Automated APK** | GitHub Actions workflow builds `app-release.apk` on every push to `main` (and optionally on tags). |
| **Maintainable codebase** | Clean architecture (Repository → ViewModel → Compose UI), shared data models with web where possible. |

---

## 3. Non-Goals (Explicitly Out of Scope)

- iOS app (Android only for now).
- Offline-first sync engine (online-only MVP; caching for images/lists only).
- Custom payment gateway integration (reuse existing website checkout flow or Supabase Edge Functions).
- White-label / multi-tenant support.

---

## 4. Anti-Goals (What Would Make This a Failure)

- Duplicating business logic in Kotlin that already lives in Supabase (RLS, RPCs, DB triggers) — **use Supabase as the source of truth**.
- Building a WebView wrapper — user rejected this.
- Requiring local Android SDK to verify the build — **GitHub Actions must be the sole build path**.
- Shipping an APK that crashes on API 24+ (minSdk 24, targetSdk 34).

---

## 5. Constraints

| Constraint | Detail |
|------------|--------|
| **Backend** | Supabase (PostgreSQL + Auth + Realtime + Storage). All APIs via Supabase JS/REST; Kotlin will call REST directly or use a lightweight wrapper. |
| **Auth** | Supabase Auth (email/password, magic link, OAuth). Session persisted via `SharedPreferences` / `DataStore`. |
| **Language** | Kotlin 1.9+, Jetpack Compose (Material3), Coroutines/Flow. |
| **Min SDK** | 24 (Android 7.0). Target SDK 34. |
| **Build** | Gradle Kotlin DSL (`build.gradle.kts`). GitHub Actions `ubuntu-latest` runner with `actions/setup-java` + `android-actions/setup-android`. |
| **Repo** | Same monorepo as website (`/android` subfolder). |
| **Secrets** | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (for admin ops) stored in GitHub Actions secrets. |

---

## 6. Approaches Considered

| Approach | Description | Trade-offs | Decision |
|----------|-------------|------------|----------|
| **A. Native Kotlin + Compose (Chosen)** | Full native screens talking to Supabase REST. | + True native UX, best performance, platform features. − More code to write vs WebView. | ✅ **Selected** — matches user's "native paddhati" request. |
| **B. WebView Wrapper** | Load `https://parts-market.pages.dev` inside `WebView`. | + Zero duplicate code, instant feature parity. − Not native feel, no push notifications, scroll/perf issues, can't use platform APIs. | ❌ Rejected — user said "Native paddhati use karo". |
| **C. Capacitor / Ionic** | Web app wrapped in native container with plugin bridge. | + Reuse web code, access some native APIs. − Still WebView-based UI, larger bundle, extra layer. | ❌ Rejected — not truly native. |
| **D. Flutter** | Cross-platform Dart framework. | + Single codebase for iOS later. − Different language, user asked for Kotlin. | ❌ Rejected — user chose Kotlin. |

---

## 7. Architecture (High-Level)

```
app/
├── data/
│   ├── remote/          # Supabase REST client (Ktor/OkHttp)
│   ├── model/           # Data classes (Product, Order, Category, BikeFilter, User, etc.)
│   └── repository/      # Repository interfaces + impl (ProductRepo, OrderRepo, AuthRepo, AdminRepo)
├── domain/              # Use cases (GetProducts, PlaceOrder, SyncWishlist, AdminCrudProduct...)
├── presentation/
│   ├── ui/              # Compose screens (Home, ProductDetail, Cart, Checkout, Orders, AdminDashboard...)
│   ├── viewmodel/       # ViewModels (Hilt/Koin DI)
│   └── theme/           # Material3 theme, typography, colors (match website design tokens)
├── di/                  # Dependency injection (Hilt or Koin)
└── util/                # Extensions, constants, ImageLoader (Coil), DateUtils
```

**Key libraries:**
- **Network:** Ktor Client (or OkHttp + Moshi) for Supabase REST.
- **DI:** Hilt (standard) or Koin (lighter).
- **Image loading:** Coil (Compose).
- **Navigation:** Navigation Compose.
- **Async:** Coroutines + Flow.
- **Settings:** DataStore (preferences).
- **Notifications:** Firebase Cloud Messaging (later phase).

---

## 8. Data Sync Strategy

| Operation | How |
|-----------|-----|
| **Read (products, categories, bikes)** | GET `/rest/v1/<table>?select=*` with query params; cache in memory/Flow. |
| **Write (orders, wishlist, admin CRUD)** | POST/PATCH/DELETE to Supabase REST with `apikey` + `Authorization: Bearer <user_jwt>`. |
| **Auth** | Supabase Auth `signInWithPassword`, `signUp`, `resetPasswordForEmail`. Store `access_token` + `refresh_token` in DataStore; auto-refresh via Supabase `auth/refresh` endpoint. |
| **Realtime (optional v2)** | Supabase Realtime WebSocket for live order updates / new product alerts. MVP: pull-to-refresh. |

**RLS (Row Level Security):** All data access goes through Supabase RLS policies — same as website. Admin operations use `service_role` key (server-side only, via GitHub Actions secret or a dedicated Edge Function).

---

## 9. Screen Map (MVP)

**Customer:**
1. Splash / Onboarding
2. Home (hero, categories, featured products, bike selector)
3. Product List (grid, filters: category, bike, price, search)
4. Product Detail (images, specs, bike compatibility, add to cart/wishlist)
5. Wishlist
6. Cart
7. Checkout (address, delivery, payment — reuse web checkout or Supabase Edge Function)
8. Orders List + Order Detail + Track
9. Profile / Settings (language, theme, logout)

**Admin (gated by `is_admin` claim in JWT):**
10. Admin Dashboard (stats, recent orders)
11. Product Management (list, create, edit, delete, images)
12. Bike Filter & Model Management
13. Order Management (list, status update, print)
14. Category Management

---

## 10. GitHub Actions Workflow (`.github/workflows/android-build.yml`)

```yaml
name: Build Android APK
on:
  push:
    branches: [main]
  workflow_dispatch:
  pull_request:

jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'
          cache: gradle
      - uses: android-actions/setup-android@v3
        with:
          api-level: 34
          ndk-version: r26c
          build-tools-version: 34.0.0
      - name: Grant execute permission for gradlew
        run: chmod +x ./android/gradlew
      - name: Build Release APK
        run: ./android/gradlew :app:assembleRelease
        working-directory: ./android
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_ANON_KEY: ${{ secrets.SUPABASE_ANON_KEY }}
      - name: Upload APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: app-release-apk
          path: android/app/build/outputs/apk/release/app-release.apk
          retention-days: 30
```

**Secrets to add in GitHub repo settings:**
- `SUPABASE_URL` (e.g., `https://yxptguaexcanlmvomlny.supabase.co`)
- `SUPABASE_ANON_KEY` (public anon key)
- (Optional) `SUPABASE_SERVICE_ROLE_KEY` — only if build-time admin seeding needed.

---

## 11. What's Left to the Builder (Implementation Details)

- Exact Supabase table/column mapping → Kotlin data classes.
- Compose theme tokens (colors, typography) extracted from website's `styles.css` / `theme-engine.js`.
- Navigation graph and deep links (e.g., `partsmarket://product/123`).
- Image loading strategy (Supabase Storage public URLs + Coil).
- Error handling / empty states / loading skeletons matching website's UX.
- Bengali/English localization (reuse `i18n.js` strings).
- Admin role check: decode JWT `app_metadata.role == 'admin'` or custom claim.
- Unit tests for repositories; UI tests for critical flows (optional for MVP).
- Signing config for release (keystore in GitHub secrets or Play Console later).

---

## 12. Approval

**Please review this design. Reply with:**

- **"Approved"** — I will invoke `superpowers:writing-plans` and create the implementation plan.
- **"Changes needed: <details>"** — I will update the doc and re-present.
- **"Skip questions, just build"** — I will proceed with this design as-is (skill gate passes).

---

*Generated via superpowers:brainstorming skill. Next step: superpowers:writing-plans upon approval.*