# Schematics Board

Commercial web platform for **Schematics Board** — licensed hardware diagnostics software for
independent mobile, tablet and laptop repair engineers.

The website handles product marketing, plan selection, payment, licence issuance and licence
activation for the desktop application. The desktop application verifies its entitlement against
this backend and unlocks the licensed reference workspace.

Everything here is legitimate commercial software: circuit reference, board layout and bitmap
viewing, diode and voltage measurement baselines, and repair documentation support.

---

## Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router, React Server Components) |
| Language | TypeScript, strict mode |
| Styling | Tailwind CSS with CSS custom-property design tokens |
| Data | Prisma ORM + PostgreSQL |
| Validation | zod at every API boundary |
| Crypto | Node `crypto` — SHA-256, AES-256-GCM, HMAC-SHA256 |
| Tests | Vitest |

---

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file
cp .env.example .env        # Windows: copy .env.example .env

# 3. Start PostgreSQL (optional — needed for real purchases)
docker compose up -d

# 4. Create tables and seed catalogue data
npm run db:push
npm run db:seed

# 5. Run the site
npm run dev                 # http://localhost:3000
```

The site renders and the licence engine tests pass **without a database**, because the marketing
pages are static and the sandbox payment adapter requires no keys. A database is required for
checkout, webhook processing and licence activation.

### Useful scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | `prisma generate` + production build |
| `npm run typecheck` | TypeScript check with no emit |
| `npm test` | Licence and gateway unit tests |
| `npm run db:push` | Sync Prisma schema to the database |
| `npm run db:seed` | Seed hardware model catalogue |
| `npm run db:studio` | Inspect data in Prisma Studio |
| `npm run sandbox:smoke` | Exercise checkout → webhook → key issuance locally |

---

## Configuration

All variables are documented in [`.env.example`](.env.example). The essentials:

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical origin used in metadata and redirects |
| `NEXT_PUBLIC_APP_DOWNLOAD_URL` | Later | **Your desktop installer link.** Empty = download page shows a pending state |
| `DATABASE_URL` | For purchases | PostgreSQL connection string |
| `PAYMENT_PROVIDER` | Yes | `sandbox`, `stripe`, `razorpay` or `paypal` |
| `PAYMENT_SECRET_KEY` | When provider ≠ sandbox | Server only |
| `PAYMENT_WEBHOOK_SECRET` | When provider ≠ sandbox | Server only |
| `LICENSE_HASH_SECRET` | Yes in production | Pepper for key hashes |
| `LICENSE_ENCRYPTION_SECRET` | Yes in production | 64 hex chars (32 bytes) for AES-256-GCM |
| `ENTITLEMENT_TOKEN_SECRET` | Yes in production | HMAC secret for activation tokens |

`getServerConfig()` refuses to run in the browser, so server secrets can never be bundled into
client components. Only `src/lib/public-config.ts` values are safe client-side.

### Connecting the real payment gateway

1. Set `PAYMENT_PROVIDER` and add `PAYMENT_PUBLIC_KEY`, `PAYMENT_SECRET_KEY`,
   `PAYMENT_WEBHOOK_SECRET`.
2. Open [`src/lib/payment-gateway.ts`](src/lib/payment-gateway.ts) and complete the single
   `IMPLEMENT` block inside the matching adapter (`createCheckout` and `verifyWebhook`).
3. Point the provider dashboard webhook at `POST {SITE_URL}/api/webhooks/payment`.
4. Run `/api/health` — it reports every missing key so you can confirm readiness before switching
   traffic.

Until then `PAYMENT_PROVIDER=sandbox` completes the entire flow with simulated checkout and a
locally signed webhook.

---

## Purchase flow

```text
Pricing page
   │  POST /api/checkout  { planCode, email, name }
   ▼
Pending Order created ──► gateway checkout session returned ──► browser redirects
   │
   ▼  customer pays
POST /api/webhooks/payment  (signature verified, idempotent by transaction id)
   │
   ▼
Order → PAID  ──►  LicenceKey generated, hashed, encrypted
   │
   ▼
Redirect to /checkout/success?token=…  ──►  key revealed once
```

## Activation flow

```text
Desktop app                         Backend
   │  POST /api/license/activate       │
   │  { licenseKey, deviceId, … }      │
   ├──────────────────────────────────►│ checksum → hash lookup → plan →
   │                                   │ expiry → status → device slots
   │◄──────────────────────────────────┤ entitlement token + expiry
   │                                   │
   │  POST /api/license/verify         │
   │  { licenseKey, deviceId, token }  │
   ├──────────────────────────────────►│ token, licence, device re-checked
   │◄──────────────────────────────────┤ active entitlement + plan detail
```

### Endpoint reference

| Endpoint | Method | Body | Response `data` |
| --- | --- | --- | --- |
| `/api/checkout` | POST | `{ planCode, email, name? }` | `{ orderReference, checkoutUrl, provider }` |
| `/api/webhooks/payment` | POST | Provider payload | `{ received: true }` |
| `/api/orders/[token]` | GET | — | `{ status, planCode, licenseKey? }` |
| `/api/license/activate` | POST | `{ licenseKey, deviceId, deviceLabel?, platform? }` | `{ entitlementToken, planCode, expiresAt, deviceLimit, devicesUsed }` |
| `/api/license/verify` | POST | `{ licenseKey, deviceId, entitlementToken? }` | `{ active, planCode, expiresAt, daysRemaining, reason? }` |
| `/api/health` | GET | — | `{ checks[] }` |

Every response uses one envelope:

```json
{ "ok": true, "data": { } }
{ "ok": false, "error": { "code": "DEVICE_LIMIT_REACHED", "message": "…" } }
```

Error codes are stable strings, so the desktop client can branch on them without parsing prose.

---

## Plans

| Code | Price | Validity | Device slots |
| --- | --- | --- | --- |
| `SIX_MONTH` | USD 20 | 180 days | 2 |
| `LIFETIME` | USD 200 | No expiry | 3 |

Prices live in [`src/data/plans.ts`](src/data/plans.ts) and are re-validated server-side in
`/api/checkout`; the browser never submits an amount.

## Licence key format

```text
SB1-7KQD-9T2X-4M8Z-C
 │   │    │    │   └── checksum character
 │   └────┴────┘────── 12 Crockford base32 characters
 └── tier digit: 1 = 6-month, 2 = lifetime
```

The checksum rejects typos before any database call. Keys are stored as a SHA-256 hash for lookup
and AES-256-GCM ciphertext for one-time delivery — never as plaintext.

---

## Security notes

- API responses are `no-store`; the site sends HSTS, `X-Frame-Options: DENY`, `nosniff` and a
  restrictive `Permissions-Policy` (see [`next.config.mjs`](next.config.mjs)).
- Webhook signatures are verified before any state change, and writes are idempotent by
  provider transaction id.
- Checkout, activation and verify routes are rate limited per IP and per identifier.
- Secrets never enter the client bundle; `getServerConfig()` throws in a browser context.
- Errors are mapped to stable codes — no stack traces or database messages reach the client.
- Rotating `LICENSE_HASH_SECRET` invalidates all key lookups: treat it as permanent.

---

## Content policy

All copy, slugs, metadata, comments and seed data describe legitimate diagnostics and reference
work only. The repository is deliberately free of unauthorised-access and infringement vocabulary in
every form, and seed data contains descriptive catalogue metadata only — never reference content
itself.

The audit below scans every authored file and reports any hit with file, line and preview:

```bash
node scripts/copy-audit.mjs
```

---

## Project layout

```text
board/
├── prisma/                 schema + seed
├── public/                 static assets
├── scripts/                sandbox smoke test
├── src/
│   ├── app/                routes, API handlers, sitemap, robots
│   ├── components/         layout and UI components
│   ├── content/legal/      structured legal documents
│   ├── data/               plans, categories, FAQ, site config
│   ├── lib/                config, crypto, licence, gateway, http, SEO
│   ├── models/             per-entity domain modules and repositories
│   └── types/              shared types
└── tests/                  unit tests
```

## Deployment checklist

1. Provision PostgreSQL and set `DATABASE_URL`.
2. Generate strong values for `LICENSE_HASH_SECRET`, `LICENSE_ENCRYPTION_SECRET` and
   `ENTITLEMENT_TOKEN_SECRET`.
3. Set `NEXT_PUBLIC_SITE_URL` to the production origin.
4. `npm run db:push` (or `prisma migrate deploy`) and `npm run db:seed`.
5. Connect the gateway, then confirm `/api/health` reports all green.
6. Publish the installer and set `NEXT_PUBLIC_APP_DOWNLOAD_URL`.
7. Submit `sitemap.xml` in your search console.
