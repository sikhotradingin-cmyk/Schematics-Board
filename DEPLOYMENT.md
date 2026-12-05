# Deployment Guide — Vercel + Payment Gateway

This document covers taking Schematics Board live, and the exact steps to enable
Razorpay once the account is approved. **No gateway keys are wired yet** — the
site runs on the `sandbox` provider, which completes the entire
purchase-to-activation flow without a real payment.

---

## 1. Repository layout and Vercel

The repository root **is** the Next.js application root. `package.json`,
`next.config.mjs` and `prisma/` all live at the top level, so Vercel detects the
framework automatically with no Root Directory override.

```text
Schematics-Board/         ← repository root == app root
├── package.json
├── next.config.mjs
├── prisma/
├── src/
└── ...
```

### Import the project

1. Push to `main` (see below).
2. In Vercel, choose **Add New → Project** and import the repository.
3. Framework preset auto-detects **Next.js**. Leave Build Command as the default;
   `postinstall` runs `prisma generate`, and the build runs `next build`.
4. Add the environment variables from section 3 **before** the first deploy.

### Create the database first

Provision a managed PostgreSQL instance (Neon, Supabase or Prisma Postgres).
Use the **pooled** connection string for serverless:

```text
postgresql://USER:PASSWORD@HOST/DB?sslmode=require&pgbouncer=true&connection_limit=1
```

Then create the tables once, from your machine against that database:

```bash
DATABASE_URL="<pooled-url>" npm run db:push
DATABASE_URL="<pooled-url>" npm run db:seed
```

For ongoing schema changes prefer versioned migrations:

```bash
npm run db:migrate      # creates a migration locally
npm run db:deploy       # applies pending migrations in CI/Vercel
```

---

## 2. Generate production secrets

Never reuse the development placeholders. Generate three independent values:

```bash
openssl rand -base64 48    # LICENSE_HASH_SECRET
openssl rand -hex 32       # LICENSE_ENCRYPTION_SECRET  (must be 64 hex chars)
openssl rand -base64 48    # ENTITLEMENT_TOKEN_SECRET
```

> **`LICENSE_HASH_SECRET` is permanent.** Rotating it invalidates every existing
> licence key lookup. Back it up outside the platform before going live.

---

## 3. Vercel environment variables

Add each under **Project → Settings → Environment Variables**, for
Production (and Preview if you want preview deploys to work).

| Variable | Required | Example / notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | `https://your-domain.com` — no trailing slash |
| `DATABASE_URL` | Yes | Pooled Postgres connection string |
| `PAYMENT_PROVIDER` | Yes | `sandbox` now, `razorpay` after approval |
| `LICENSE_HASH_SECRET` | Yes | From `openssl rand -base64 48` |
| `LICENSE_ENCRYPTION_SECRET` | Yes | 64 hex chars |
| `ENTITLEMENT_TOKEN_SECRET` | Yes | From `openssl rand -base64 48` |
| `NEXT_PUBLIC_APP_DOWNLOAD_URL` | Later | Installer URL; page shows a pending state until set |
| `NEXT_PUBLIC_APP_VERSION` | Optional | Shown on the download page |
| `NEXT_PUBLIC_APP_DOWNLOAD_SHA256` | Optional | Integrity hash |
| `PAYMENT_PUBLIC_KEY` | At go-live | Gateway key id |
| `PAYMENT_SECRET_KEY` | At go-live | Gateway key secret — server only |
| `PAYMENT_WEBHOOK_SECRET` | At go-live | Webhook signing secret |
| `NEXT_PUBLIC_ENABLE_INR_PRICING` | Optional | `true` to offer INR alongside USD |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Yes | Shown on legal and pricing pages |
| `NEXT_PUBLIC_LEGAL_ENTITY` | Yes | Registered entity name |
| `HEALTH_CHECK_TOKEN` | Optional | Enables authenticated DB probe on `/api/health` |

### Verify configuration after deploy

```bash
curl -s https://your-domain.com/api/health | jq
```

`status: "ok"` means every required check passed. A `download_url` warning is
expected until the installer is published — it never blocks the service.

---

## 4. Enabling Razorpay after approval

Everything except the two provider calls is already implemented. The adapter in
[`src/lib/payment-gateway.ts`](src/lib/payment-gateway.ts) parses Razorpay
payloads, maps statuses, and validates amounts. To go live:

### Step 1 — add keys

```env
PAYMENT_PROVIDER=razorpay
PAYMENT_PUBLIC_KEY=rzp_live_xxxxxxxx   # key id
PAYMENT_SECRET_KEY=xxxxxxxxxxxxxxxx    # key secret
PAYMENT_WEBHOOK_SECRET=xxxxxxxxxxxxxxxx
```

### Step 2 — complete two `IMPLEMENT` blocks

Open `src/lib/payment-gateway.ts`, class `RazorpayGateway`:

- **`createCheckout`** — create a payment link or order and return its URL.
  Charge `input.price.amountCents` (already in paise for INR) and attach
  `notes.orderReference`.
- **`verifyWebhook`** — compute `HMAC-SHA256(rawBody, PAYMENT_WEBHOOK_SECRET)`
  and compare it with the `x-razorpay-signature` header using `safeCompare` from
  `@/lib/crypto`.

The method comments contain the exact field names and requirements.

### Step 3 — register the webhook

In the Razorpay dashboard, add a webhook:

```text
URL:     https://your-domain.com/api/webhooks/payment
Events:  payment.captured, payment.failed, refund.processed
Secret:  <same value as PAYMENT_WEBHOOK_SECRET>
```

The handler verifies the signature, matches the order by reference, rejects
amount or currency mismatches, and is idempotent by transaction id.

### Step 4 — enable regional pricing (optional)

Confirm the INR figures in [`src/data/currencies.ts`](src/data/currencies.ts)
are the ones you want to charge, then set:

```env
NEXT_PUBLIC_ENABLE_INR_PRICING=true
```

The pricing page then shows the INR alternative, a currency selector appears at
checkout, and `/api/checkout` accepts an INR preference. Amounts stay
server-authoritative — the browser only expresses a preference.

### Step 5 — verify before announcing

1. `curl /api/health` → all required checks green, provider reports Razorpay keys present.
2. Complete one real low-value purchase end to end.
3. Confirm the key appears on `/checkout/success` and that
   `POST /api/license/activate` accepts it.
4. Confirm `/checkout/sandbox` now redirects to `/pricing` (it is disabled
   automatically when a real provider is active).

---

## 5. Pricing reference

| Plan | USD | INR (flag-gated) | Validity | Devices |
| --- | --- | --- | --- | --- |
| `SIX_MONTH` | $20 | ₹1,900 | 180 days | 2 |
| `LIFETIME` | $200 | ₹19,000 | No expiry | 3 |

Amounts live in exactly one place: [`src/data/currencies.ts`](src/data/currencies.ts).
A unit test asserts the catalogue price and the charged price stay in agreement,
so editing one without the other fails CI.

---

## 6. Post-deploy checklist

- [ ] `NEXT_PUBLIC_SITE_URL` matches the live origin (canonical URLs depend on it)
- [ ] `/api/health` reports `ok`
- [ ] Database tables created and hardware catalogue seeded
- [ ] `NEXT_PUBLIC_APP_DOWNLOAD_URL` set once the installer is published
- [ ] Legal pages reviewed for your registered entity and jurisdiction
- [ ] Support email is monitored
- [ ] `sitemap.xml` submitted in Google Search Console
- [ ] Licence secrets backed up outside the platform

## 7. Security notes

- Only `NEXT_PUBLIC_*` values reach the browser; secrets are read through
  `getServerConfig()`, which throws if called in a browser context.
- API responses are `no-store`; the site sends HSTS, `X-Frame-Options: DENY`,
  `nosniff` and a restrictive `Permissions-Policy`.
- Webhook deliveries are signature-verified before any state change.
- Checkout, activation and verification are rate limited per IP and per device.
- Licence keys are stored as a peppered SHA-256 hash plus AES-256-GCM ciphertext,
  never as plaintext.
