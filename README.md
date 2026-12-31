# MolTol — Neighbourhood Grocery Price Tracker

MolTol is a mobile grocery price tracker built with React Native, Expo, Expo Router, and Supabase. It lets shoppers in a neighbourhood share prices they paid for everyday groceries, view a fair usual price per kg/litre (or item unit), and compare local shops from cheapest to most expensive.

## Overview & Purpose

Local grocery prices vary between shops and change frequently. Without a quick reference, buyers have no easy way to tell whether a quoted price is near the usual local rate. MolTol solves this with four focused screens backed by a shared PostgreSQL database on Supabase—no login forms, no personal data collection, no ads, and no payments.

## Core Features & Workflow

1. **Choose My Area** (`src/app/choose-area.jsx`)
   - Loads neighbourhoods from Supabase (`areas`).
   - User selects an area (e.g., Johar Town, Model Town, Walled City) and returns to Home.
2. **Home** (`src/app/(tabs)/index.jsx`)
   - Displays the selected area, grocery categories, and featured grocery items with real report counts and usual prices for that area.
   - Pull-to-refresh and automatic reload on focus keep data current after submitting a report.
3. **Item Prices** (`src/app/item-prices.jsx`)
   - Shows the usual price per comparison unit (or `Not enough reports yet` when fewer than 3 valid reports exist).
   - Notes how many extreme outlier prices were excluded when applicable.
   - Lists shops in the selected area that have approved reports for that item, using each shop's latest valid price, sorted **cheapest first**.
   - Displays a neutral red **Above usual price** indicator when a shop has at least 3 recent valid approved reports and its latest price is strictly more than 15% above the usual price.
4. **Report a Price** (`src/app/report-price.jsx`)
   - Select category, grocery item, shop (area-specific list from Supabase) or **Other Shop** to add a new shop name, quantity, and price paid in PKR.
   - Previews the normalized unit price live using `src/utils/priceNormalization.js`.
   - Authenticates silently via Supabase anonymous sign-in, prevents duplicate submissions from rapid taps or post-confirmation re-taps, preserves all form values if submission fails, and returns to Home with the updated area/item context after confirmed insertion.

### Navigation Flows

- `Home → Choose Area → Home → Item Prices → Report a Price → Send → Home`
- `Home → Report a Price → Send → Home`

### Scope Note

MolTol intentionally excludes email/password login, user profiles, payments, GPS/maps, WhatsApp/SMS integration, push notifications, receipt photos, admin web panels, AI/ML prediction, price trend charts, and report history screens.

## Technology Stack

- **Mobile Framework:** React Native `0.88.1` with Expo SDK `58` (`expo ~58.0.26`)
- **UI & Navigation:** Expo Router `~58.0.32` (file-based routing, `Stack` + `NativeTabs`)
- **Language:** JavaScript (`.js`/`.jsx`) for screens, data, utilities, and Supabase integration; TypeScript (`.ts`/`.tsx`) for theme/template files
- **Backend & Database:** Supabase PostgreSQL (`@supabase/supabase-js ^2.121.0`)
- **Authentication:** Supabase Anonymous Sign-ins (session persisted via `@react-native-async-storage/async-storage 2.2.0`)
- **Runtime / Package Manager:** Node.js + npm

## Project Structure

```text
MolTol-App/
├── .env.example                           # Placeholder Supabase environment variables
├── app.json                               # Expo app configuration
├── package.json                           # Dependencies and npm scripts
├── tsconfig.json                          # TypeScript configuration
├── scripts/
│   ├── verify-calculations.mjs            # Calculation, isolation, error, and workflow tests
│   └── verify-navigation.mjs              # Route contract, missing-param, and auth mock tests
├── src/
│   ├── app/
│   │   ├── _layout.jsx                    # Root Stack navigator + silent anonymous auth init
│   │   ├── (tabs)/
│   │   │   ├── _layout.jsx                # Tabs navigator wrapper
│   │   │   └── index.jsx                  # Home screen
│   │   ├── choose-area.jsx                # Choose Area screen
│   │   ├── item-prices.jsx                # Item Prices & shop comparison screen
│   │   └── report-price.jsx               # Report a Price form screen
│   ├── components/
│   │   ├── app-tabs.jsx                   # Native bottom tab configuration
│   │   └── app-tabs.web.tsx               # Expo starter web tabs (contains pre-existing TS errors)
│   ├── constants/
│   │   └── theme.ts                       # MolTol green branding tokens, spacing, fonts
│   ├── data/
│   │   ├── models.js                      # Shared constants, slugify, param & factory helpers
│   │   ├── catalog.js                     # 15 categories, 14 Lahore areas, 100 products
│   │   ├── demoData.js                    # Starter demo shops/reports (NOT used as live fallback)
│   │   └── index.js                       # Data barrel exports
│   ├── hooks/
│   │   └── use-anonymous-auth.js          # Silent anonymous session hook
│   ├── lib/
│   │   ├── supabase.js                    # Supabase client (EXPO_PUBLIC_ + AsyncStorage)
│   │   ├── auth.js                        # Session reuse, refresh, anonymous sign-in helper
│   │   ├── priceQueries.js                # Area/category/product/report reads & error mapping
│   │   ├── priceReports.js                # Shop lookup/create & price report submission
│   │   └── index.js                       # Lib barrel exports
│   └── utils/
│       ├── priceNormalization.js          # Quantity parsing, unit conversion, input validation
│       ├── priceCalculation.js            # Median, outlier filter, recency, shop comparison
│       └── index.js                       # Utility barrel exports
└── supabase/
    ├── migrations/
    │   └── 001_initial_schema.sql         # Tables, constraints, indexes, grants, RLS policies
    └── seed.sql                           # Idempotent catalog & starter shops seed
```

> **Note on starter demo data:** `src/data/demoData.js` is retained only for isolated automated tests and seed generation. Home, Choose Area, Item Prices, and Report a Price **never** substitute demo prices when Supabase fails or has no reports.

## Prerequisites

- Node.js (v20+ recommended; verified with Node `v24.12.0` and npm `11.13.0`)
- A free [Supabase](https://supabase.com/dashboard/) account and project
- **Expo Go** installed on an Android or iOS device (or an emulator/simulator)

## Installation & Local Setup

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/4hmad69/MolTol-App.git
   cd MolTol-App
   npm install
   ```

2. Create your local `.env` file from `.env.example`:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Fill in your Supabase project values in `.env`:

   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
   ```

   - Use your project's **`sb_publishable_...`** key (`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
   - **Never** put a `sb_secret_...` or `service_role` key in the mobile app. `src/lib/supabase.js` explicitly rejects `sb_secret_` keys if misconfigured.
   - `.env` is ignored by `.gitignore` and must never be committed.

4. Configure your Supabase project (see **Supabase Setup** below).

5. Start the Expo development server:

   ```bash
   npx expo start
   ```

6. Scan the QR code with **Expo Go** on your phone (make sure your phone and computer share the same network, or pass `--tunnel` if needed).

## Supabase Setup

### 1. Enable Anonymous Sign-ins

In your Supabase Dashboard:

1. Open **Authentication → Sign In / Providers** (or **Authentication → Providers**).
2. Enable **Anonymous sign-ins**.
3. Ensure **Data API** is enabled under project API settings.

### 2. Run Database Schema & Seed SQL (In Order)

Open **SQL Editor** in the Supabase Dashboard and execute these two files in order:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/seed.sql`

After seeding, expected baseline row counts are:

| Table | Seeded Rows | Description |
| :--- | :---: | :--- |
| `categories` | `15` | Grocery categories with icons and descriptions |
| `areas` | `14` | Predefined Lahore neighbourhoods |
| `products` | `100` | Products with pack units and comparison units |
| `shops` | `23` | Starter shops across 7 areas (clearly demo/starter entries) |
| `price_reports` | `0` | Populated only by authenticated anonymous user submissions |

`price_reports` is intentionally not seeded in `seed.sql` because `submitted_by` references a real `auth.users(id)` record enforced by a foreign key and RLS.

## Database Schema

All tables live in the `public` schema with UUID primary keys and `timestamptz` timestamps:

- **`categories`** — `id`, `slug` (unique), `name` (unique), `description`, `icon`, `created_at`
- **`areas`** — `id`, `slug` (unique), `name` (unique), `created_at`
- **`products`** — `id`, `slug` (unique), `category_id` (FK → `categories.id`), `name` (unique), `unit`, `comparison_unit` (`kg`, `litre`, `dozen`, `pack`, `bar`, `large`), `created_at`
- **`shops`** — `id`, `area_id` (FK → `areas.id`), `name`, `name_normalized` (generated lowercase trimmed column), `created_by` (default `auth.uid()`, FK → `auth.users.id`), `created_at`
  - Enforces `unique (area_id, name_normalized)` to prevent duplicate shop names in the same area.
  - Exposes `unique (id, area_id)` so `price_reports` guarantees a shop belongs to the reported area.
- **`price_reports`** — `id`, `product_id` (FK → `products.id`), `area_id` (FK → `areas.id`), `shop_id`, `submitted_by` (default `auth.uid()`, FK → `auth.users.id`), `quantity` (`> 0`), `quantity_unit` (`kg`, `g`, `litre`, `ml`, `dozen`, `pack`, `bar`, `large`), `original_price` (`> 0`), `normalized_price` (`> 0`), `comparison_unit`, `is_approved` (default `true`), `created_at`
  - Composite FK `(shop_id, area_id) → shops(id, area_id)` enforces area integrity at the database level.
  - Indexed on `(area_id, product_id, created_at desc)`, `(shop_id, product_id, created_at desc)`, and `(submitted_by)`.

## Anonymous Authentication

- No login screen, email address, password, phone number, or personal profile is used.
- `src/app/_layout.jsx` calls `useAnonymousAuth()` silently at app startup.
- `src/lib/auth.js` (`ensureAnonymousSession`) reuses any valid non-expired session stored in `AsyncStorage`, calls `refreshSession()` when near/past expiry (30-second skew), falls back to `signInAnonymously()` only when needed, and deduplicates concurrent auth calls with a `WeakMap`.
- The authenticated anonymous user's UUID (`auth.uid()`) is stored as `submitted_by` on price reports and `created_by` on newly added shops.

## Row Level Security (RLS) & Security Considerations

- RLS is enabled on all 5 tables (`categories`, `areas`, `products`, `shops`, `price_reports`).
- Default privileges are revoked from `anon` and `authenticated`, then granted minimally:
  - `SELECT` on `categories`, `areas`, `products`, and `shops` for `anon` and `authenticated`.
  - `SELECT` on `price_reports` for `anon` and `authenticated`, restricted strictly to `is_approved = true`.
  - `INSERT` on `shops` for `authenticated` only, enforcing `created_by = auth.uid()` and shop name length `2–120`.
  - `INSERT` on `price_reports` for `authenticated` only, enforcing `submitted_by = auth.uid()`, `is_approved = true`, and strictly positive `quantity`, `original_price`, and `normalized_price`.
- No client `UPDATE` or `DELETE` policies are granted.
- Impersonation attempts with a mismatched `submitted_by` UUID are rejected by PostgreSQL RLS (error code `42501`).
- User-facing error helpers (`getFriendlyLoadErrorMessage`, `getFriendlyReportErrorMessage`, `getFriendlyAuthErrorMessage`) map Postgres/network errors to safe messages and never expose internal table names, SQL codes, credentials, or stack traces.

## Price Calculation Rules

Implemented deterministically in `src/utils/priceNormalization.js` and `src/utils/priceCalculation.js`:

1. **Quantity & Price Normalization**
   - Supports `kg`, `g`, `litre`/`liter`/`l`, `ml`, `dozen`, `pack`, `bar`, and `large` (plus common singular/plural/short aliases and decimals).
   - Converts grams → kg and millilitres → litre so prices compare apples-to-apples (e.g., `500 g` at `Rs. 88` → `Rs. 176/kg`).
   - Validates positive prices and compatible unit families.
2. **Valid Report Filtering**
   - Includes only reports matching the selected `areaId` and `productId` (and matching `shopAreaId` when joined), with `isApproved === true`, finite positive `normalizedPrice`, and valid `createdAt`.
3. **Outlier Exclusion**
   - Fewer than 3 valid reports: keeps all (insufficient baseline).
   - Exactly 3 valid reports: keeps prices within `[0.5 × median, 1.8 × median]`.
   - 4 or more valid reports: applies Tukey IQR fence `[Q1 − 1.5 × IQR, Q3 + 1.5 × IQR]` (falls back to `[0.5 × median, 1.8 × median]` when `IQR === 0`).
4. **Recency Weighting & Usual Price**
   - Calculates a **recency-weighted median** across non-outlier valid reports:
     - `0–7 days old`: weight `3`
     - `8–14 days old`: weight `2`
     - `15–30 days old`: weight `1`
     - `> 30 days old`: weight `0.5`
   - Requires at least **3 valid non-outlier reports** to display a usual price; otherwise shows `Not enough reports yet`.
5. **Shop Comparison & Above-Usual-Price Indicator**
   - Groups non-outlier valid reports by shop, displays each shop's latest valid price, and sorts **cheapest first** (alphabetical tie-break).
   - Counts recent valid approved reports within the last **14 days**.
   - Shows the red **Above usual price** label only when **all three** hold:
     1. Enough valid reports exist to calculate a usual price.
     2. The shop has at least **3 recent valid approved reports**.
     3. The shop's latest displayed price is **strictly greater than 15%** above the usual price (exact 15%, e.g., `Rs. 115` vs `Rs. 100` or `Rs. 184` vs `Rs. 160`, is **not** flagged).

## Automated Tests & Scripts

Run all repeatable offline automated tests (no writes to the live Supabase database):

```bash
npm test
```

Or run them individually:

```bash
npm run test:calculations   # node scripts/verify-calculations.mjs
npm run test:navigation     # node scripts/verify-navigation.mjs
```

- `verify-calculations.mjs` tests unit normalization, validation, median & weighted median, recency tier boundaries, IQR & zero-IQR outlier exclusion, 3-report minimum, strict `is_approved` checks, area/product isolation, cheapest-first sorting, exact 15% boundary, connected stateful workflow (failure, retry, shop deduplication, session reuse), and safe error mapping.
- `verify-navigation.mjs` verifies root Stack registration, route file inventory, route param contracts across all four screens, duplicate-submit locks, absence of demo fallbacks/secrets in screens, missing/invalid/array parameter handling, and mocked anonymous auth behavior.

Other useful commands:

```bash
npx tsc --noEmit    # TypeScript check
npx expo-doctor     # Expo dependency/config diagnostics
npx expo start      # Start Expo dev server
```

## Known Pre-Existing Notes

- **`npx tsc --noEmit`** reports **0 errors** in MolTol's app, data, utility, hook, and Supabase files. It exits with code `2` due to 2 pre-existing Expo starter-template errors in `src/components/app-tabs.web.tsx`:
  1. Leftover starter route `"/explore"` on `<TabTrigger>`.
  2. `TabButton` ref typing incompatibility with React Native's `Pressable`.
- **Starter `package.json` lint & SDK patch drift:** ESLint (`eslint` / `eslint-config-expo`) is not yet installed, and `expo-doctor` may note minor/patch version drift in template SDK 58 packages (`expo`, `expo-router`, `react-native`, etc.) unrelated to Supabase or MolTol's core logic.
- **No client-side report deletion or editing:** By security design (RLS), anonymous users can read approved reports and submit new reports, not modify or delete existing rows.
