# UbuntuPay API

Express 4 + TypeScript + Prisma 6 + PostgreSQL API for the UbuntuPay mobile app and admin dashboard.

```bash
cp .env.example .env
docker compose up -d
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev          # http://localhost:4000
```

Other scripts: `npm run build`, `npm start` (compiled output), `npm run typecheck`, `npm test` (vitest + supertest), `npm run db:studio`.

See the root [`README.md`](../../README.md) for demo credentials, payment and delivery guarantees, and the Paystack/SMS live-mode checklist.

## Response envelope

```json
{ "data": { }, "meta": { "page": 1, "limit": 20, "total": 42, "pages": 3 } }
{ "error": { "code": "VALIDATION_ERROR", "message": "…", "details": { }, "requestId": "…" } }
```

All routes are under `/api/v1`. Authenticated routes expect `Authorization: Bearer <accessToken>`; refresh with `POST /auth/refresh`. Access tokens last 15 minutes by default.

## Route map

| Area | Highlights |
| --- | --- |
| `auth` | register, login, refresh, logout, `GET/PATCH /auth/me`, password change |
| `fees` | public fee quote so checkout can show the exact split |
| `templates`, `collections` | public catalogue (active records only) |
| `recipients` | saved recipients for the signed-in user |
| `messages` | create, list, detail, delete drafts, retry delivery |
| `payments` | initialize, status (re-verifies live payments), simulate (simulation mode only) |
| `transactions` | history and per-reference detail with refunds |
| `notifications` | list, mark read, mark all read |
| `support` | tickets and replies |
| `deviceTokens` | FCM registration |
| `uploads` | authenticated multipart upload for images and video |
| `publicMessage` | `GET /m/:deliveryReference` HTML page for SMS recipients |
| `webhooks` | `POST /webhooks/paystack` (HMAC), `POST /webhooks/sms` (shared secret) |
| `admin/*` | stats, users, templates, collections, payments, deliveries, refunds, reports, audit log, staff and settings — role-gated |

## Payment flow

1. `POST /messages` stores the message (`DRAFT`).
2. `POST /payments/initialize` recomputes the quote server-side and creates a unique `UBP-PAY-…` transaction (`INITIALIZED` in simulation, `PENDING` after Paystack initialization in live mode).
3. Simulation: `POST /payments/:reference/simulate { "outcome": "success" }` confirms the payment and runs delivery. Live: the Paystack webhook and/or `GET /payments/:reference` verify the charge with Paystack before fulfilling.
4. Fulfilment sets the message to `PAYMENT_CONFIRMED`, then delivery moves it to `PROCESSING` and `SENT`.
5. `DELIVERED` is only written by `POST /webhooks/sms` receipts or an admin proof note. `POST /payments/:reference/simulate { "deliveryStatus": "DELIVERED" }` exists only for simulated messages.

## Fees

`computeQuote` in `src/lib/money.ts` uses integer pesewas:

- commission = gift × `commissionBps` / 10,000 (default 1,000 bps = 10%)
- processing = (gift + commission) × `processingBps` / 10,000 (default 195 bps = 1.95%)
- total = gift + commission + processing; net = gift

Rates come from the `PlatformSetting` singleton and can be changed by an admin.

## Tests

```bash
npm test
node scripts/e2e-simulation-check.mjs   # requires the API on :4000 and the seed data
```
