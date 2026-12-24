# Earnway

A monetized URL shortener built with Next.js (App Router), TypeScript, Tailwind
CSS, shadcn/ui, PostgreSQL and Prisma 8. Publishers shorten links, visitors see
a clearly labelled ad page with a countdown, and publishers are paid a share of
the ad revenue the service actually records.

Product rules that shape the code:

- Monetag is the only ad network, using Vignette Banner and In-Page Push zones.
  Tags load only on ad pages, never on dashboard, login, admin or legal pages.
- Standard links show one ad page, Pro links show two.
- A view counts only after the countdown completes. Self-views, repeat views,
  bots, VPN and proxy traffic never earn.
- Raw IP addresses are never stored; only HMAC-SHA256 digests keyed with
  `IP_HASH_SECRET`.
- New earnings are held for review before they can be withdrawn.
- Every balance change is an append-only ledger row written inside a database
  transaction.
- Published rates are estimates. Real earnings derive from daily Monetag
  revenue entered by the admin.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16, App Router, TypeScript, Turbopack |
| Brand | Earnway, set through `NEXT_PUBLIC_APP_NAME` |
| UI | Tailwind CSS 4, shadcn/ui, lucide-react line icons |
| Data | PostgreSQL 18, Prisma 8 (contract workflow) |
| Auth | Telegram Login Widget, server-side verification (stage 2) |
| Ads | Monetag Vignette Banner and In-Page Push (stage 4) |
| Tests | Vitest |

## Folder structure

```
url-shortener/
  prisma/
    schema.prisma      # data contract (models, enums, constraints)
    schema.json|.d.ts  # emitted contract artefacts (commit them)
    db.ts              # typed Prisma 8 client entry, exports db and Tx
    seed.ts            # settings, admin, demo publisher, links, ledger history
  src/
    app/
      page.tsx                     # home
      how-it-works/ rates/ faq/ contact/
      terms/ privacy/ acceptable-use/ report/
      login/ dashboard/ admin/     # placeholders until stages 2-6
      api/reports/route.ts         # public abuse-report intake
    components/
      site-header.tsx site-footer.tsx
      theme-provider.tsx theme-toggle.tsx report-form.tsx
      ui/                          # shadcn/ui primitives
    lib/
      site.ts        # brand, nav, fallback rate estimates
      money.ts       # display formatting
      earnings-math.ts# pure revenue split and withdrawal rules
      ip.ts          # HMAC hashing and client IP extraction
      db.ts          # re-export of the Prisma client
    tests/            # Vitest suites
  docker-compose.yml  # local PostgreSQL 18
  .env.example
```

## Build stages

1. Setup (this stage): scaffold, schema, theming, public pages, report intake,
   tests harness.
2. Login: Telegram Login Widget, server-side verification, sessions, admin role.
3. Links: dashboard link builder with alias and plan, copy, disable, delete.
4. Redirect and tracking: short link route, ad pages with countdown and Monetag
   tags, counted-view pipeline, fraud checks, CAPTCHA and rate limits.
5. Earnings: daily revenue entry, distribution into held earnings, ledger
   release, wallet, UPI withdrawals, charts and tests.
6. Admin: users, links, rates, limits, withdrawals, reports, bans.

Each stage ends with testing instructions in the chat.

## Local setup (stage 1)

Requirements: Node 20+, Docker (or any PostgreSQL 18 server), npm.

```powershell
Copy-Item .env.example .env
# Edit .env: set SESSION_SECRET and IP_HASH_SECRET to random 64-hex strings.
docker compose up -d db
npm install
npm run db:emit     # validates and emits the contract artefacts
npm run db:init     # creates the schema in the local database
npm run seed         # settings row, admin, demo publisher, links, ledger history
npm run test         # unit tests for money math, revenue split, ip hashing
npm run dev
```

`db:init` reconciles the live database with the contract and is the right
command for local and preview databases. For a database that changes only
through migration files, use `npm run db:plan` to author a migration package
and `npm run db:migrate` to apply it; `npm run db:verify` checks the result.

## Stage 1 test checklist

- `npm run test` passes the money, revenue-split and IP hashing suites.
- `npm run dev`, then open every public page: `/`, `/how-it-works`, `/rates`,
  `/faq`, `/contact`, `/terms`, `/privacy`, `/acceptable-use`, `/report`,
  `/login`, `/dashboard`, `/admin`. Each renders with navigation, footer and
  no console errors.
- Toggle the theme button in the header: light, dark and system mode all render
  with a single blue accent.
- On `/rates`, the Standard and Pro estimate rows appear; before the settings
  row exists the fallback estimates from `src/lib/site.ts` are shown, and after
  `npm run seed` the same values come from the database.
- On `/report`, submit a report referencing code `demo` (after seeding) and
  confirm the success message. Sending a report with details shorter than
  twenty characters returns a validation error.
- Narrow the browser to phone width: navigation collapses into the menu button
  and every page stays usable without horizontal scrolling.

## Database schema summary

- `User`: Telegram identity, role, ban state, balance, pending and lifetime
  USD totals.
- `Session`: hashed session tokens with expiry.
- `Link`: owner, unique code, destination, plan, disabled flag, view counters.
- `View`: one row per redirect attempt with a unique `(linkId, visitorId)`
  constraint, hashed IP and user agent, and a `ViewOutcome` explaining why a
  view counted or not.
- `Settings`: singleton row of estimates, revenue shares, USD to INR rate,
  hold days, daily limits and countdown seconds.
- `AdRevenue`: one row per day of recorded Monetag revenue.
- `LedgerEntry`: append-only journal with amount plus post-write balance and
  pending snapshots; application code never updates or deletes rows.
- `Withdrawal`: UPI payout requests with status history columns.
- `AbuseReport`: public reports linked to a link when the code resolves.

## Deployment outline

- Database: managed PostgreSQL 18 (for example Neon or RDS). Set
  `DATABASE_URL` and apply the schema with `db:plan` plus `db:migrate`.
- App: any Node host that runs `npm run build && npm run start` (Vercel works;
  set the same environment variables as `.env.example`).
- Required env at deploy time: `DATABASE_URL`, `SESSION_SECRET`,
  `IP_HASH_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`,
  `ADMIN_TELEGRAM_IDS`, `SAFE_BROWSING_API_KEY`, and the four Monetag variables.
  Stage 4 documents the ad-page wiring; stage 6 finalizes operational runbooks.
