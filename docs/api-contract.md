# UbuntuPay API contract (v1)

Base URL: `http://localhost:4000/api/v1`
All money values are integers in **pesewas** (GHS 10.00 = 1000). Never use floats for money.

## Envelope

Success: `{ "data": <payload>, "meta": { ...optional } }`
Error: `{ "error": { "code": "VALIDATION_ERROR", "message": "Human readable", "details": {...optional} } }`

Auth: `Authorization: Bearer <accessToken>`; access tokens live 15 minutes. Refresh tokens live 30 days, rotate on use, and are stored hashed server-side.

## Enumerations

- Role: `USER | SUPPORT | FINANCE | ADMIN | SUPER_ADMIN`
- Network: `MTN | TELECEL | AT` (UI labels: MTN MoMo, Telecel Cash, AT Money)
- MessageStatus: `DRAFT | AWAITING_PAYMENT | PAYMENT_CONFIRMED | PROCESSING | SENT | DELIVERED | FAILED | REFUNDED`
- DeliveryStatus: `PENDING | PAYMENT_CONFIRMED | PROCESSING | SENT | DELIVERED | FAILED`
- TransactionStatus: `INITIALIZED | PENDING | SUCCESS | FAILED | REFUNDED | PARTIALLY_REFUNDED`
- RefundStatus: `REQUESTED | APPROVED | PROCESSING | COMPLETED | REJECTED | FAILED`
- TicketStatus: `OPEN | PENDING | RESOLVED | CLOSED`

## Fees (GHS)

- `commissionRate`: 0.10 of the gift amount (charged to sender)
- `processingRate`: 0.0195 of (gift + commission), configurable (charged to sender)
- `totalCharged = giftAmount + commission + processingFee` (all rounded to pesewas)
- `netTransactionValue = totalCharged - commission - processingFee` (= gift to recipient)

`GET /fees/quote?amountPesewas=10000` → `{ giftAmountPesewas, commissionPesewas, processingFeePesewas, totalChargedPesewas, netAmountPesewas, commissionRate, processingRate, currency: "GHS" }`

Gift limits: 1000–100000 pesewas (GHS 10–1,000). Quick amounts: 10, 20, 50, 100, 200, 500, 1000 GHS.

## Public

| Method | Path | Body / query | Notes |
| --- | --- | --- | --- |
| GET | `/health` | — | `{ status, mode }` |
| POST | `/auth/register` | fullName, email, phone, password | → user + tokens |
| POST | `/auth/login` | email, password | → user + tokens |
| POST | `/auth/refresh` | refreshToken | rotates refresh token |
| POST | `/auth/logout` | refreshToken | revokes |
| GET | `/auth/me` | — | current user |
| PATCH | `/auth/me` | fullName?, email?, avatarUrl? | |
| POST | `/auth/change-password` | currentPassword, newPassword | |
| GET | `/collections` | — | active collections + template counts |
| GET | `/collections/:slug` | — | includes templates |
| GET | `/templates` | collection?, search?, featured? | active templates |
| GET | `/templates/:id` | — | template detail |
| GET | `/fees/quote` | amountPesewas | fee breakdown |
| GET | `/support/faq` | — | static FAQ |

## User (auth required)

| Method | Path | Body / query | Notes |
| --- | --- | --- | --- |
| GET | `/recipients` | search? | own saved recipients |
| POST | `/recipients` | fullName, phone, network, email? | upsert by phone |
| PATCH | `/recipients/:id` | fields | own only |
| DELETE | `/recipients/:id` | — | own only |
| POST | `/messages` | templateId?, subject, body, recipient{fullName,phone,network,email?}, giftAmountPesewas, media? | creates DRAFT |
| GET | `/messages` | status?, page?, limit? | own, newest first |
| GET | `/messages/:id` | — | own; includes transaction + events |
| PATCH | `/messages/:id` | subject?, body?, giftAmountPesewas?, recipient?, media? | DRAFT / FAILED only |
| DELETE | `/messages/:id` | — | DRAFT only |
| POST | `/messages/:id/retry-delivery` | — | paid messages that FAILED |
| POST | `/payments/initialize` | messageId, amountPesewas, network, phone, email? | server recomputes fees; returns payment |
| GET | `/payments/:reference` | — | polls provider, server-verifies, updates state |
| GET | `/transactions` | status?, page?, limit? | own |
| GET | `/transactions/:reference` | — | own |
| GET | `/notifications` | unreadOnly? | own |
| POST | `/notifications/:id/read` | — | |
| POST | `/notifications/read-all` | — | |
| POST | `/device-tokens` | token, platform | FCM registration |
| GET | `/support/tickets` | — | own |
| POST | `/support/tickets` | subject, category, message | |
| GET | `/support/tickets/:id` | — | own |
| POST | `/support/tickets/:id/messages` | body | |
| POST | `/uploads` | multipart `file` | images ≤ 8MB, video ≤ 50MB |

### Payment initialize response

```json
{
  "data": {
    "payment": {
      "reference": "UBP-PAY-9F3K2A",
      "authorizationUrl": "https://checkout.paystack.com/...",
      "accessCode": "abc123",
      "simulated": false,
      "mode": "live"
    },
    "quote": { "giftAmountPesewas": 10000, "commissionPesewas": 1000, "processingFeePesewas": 214, "totalChargedPesewas": 11214, "netAmountPesewas": 10000 },
    "message": { "id": "...", "reference": "UBP-MSG-..." }
  }
}
```

In `PAYMENT_MODE=simulation` (default when no `PAYSTACK_SECRET_KEY`), initialize returns `simulated: true`, `mode: "simulation"`, and a local `authorizationUrl` of `null` plus `simulationToken`. Only in simulation may `POST /payments/:reference/simulate` succeed; it must be disabled when `NODE_ENV=production`. Every simulated record must set `isSimulated: true` so neither app can present it as a real payment.

`POST /payments/:reference/simulate` body: `{ "outcome": "success" | "failure", "reason"?: string, "deliveryStatus"?: "SENT" | "DELIVERED" }`. Success runs the normal server-side fulfil path (message → `PAYMENT_CONFIRMED`, then `PROCESSING` → `SENT`); `deliveryStatus: "DELIVERED"` additionally records a simulated SMS delivery receipt, which is the only way a simulated message reaches `DELIVERED` without an admin proof note.

Re-initializing a message that is `DRAFT`, `AWAITING_PAYMENT` or `FAILED` is allowed and creates a fresh reference for the retry; an `AWAITING_PAYMENT` message rejects a different amount with `409 AMOUNT_CHANGED` (`expectedAmountPesewas` in details). Paid messages return `409`. The mobile app uses this to resume payment from the message screen.

### Webhooks

- `POST /webhooks/paystack` — raw JSON body, HMAC SHA512 `x-paystack-signature`. Verify signature, dedupe on provider event id, then call Paystack verify before marking SUCCESS. Respond 200 fast.
- `POST /webhooks/sms` — provider delivery report (shared-secret header). Marks SENT → DELIVERED only on real provider "delivered" receipts.

## Admin (role-gated; SUPPORT read-only, FINANCE payments/reports, ADMIN manage, SUPER_ADMIN roles/settings)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/admin/stats?range=7d|30d|90d` | counts, GMV, commission, fees, net, delivery rate, series |
| GET | `/admin/users` | search, status, role, pagination |
| PATCH | `/admin/users/:id` | status, role (SUPER_ADMIN for roles) |
| GET | `/admin/transactions` | filters + pagination |
| GET | `/admin/payments` | payment monitoring |
| POST | `/admin/transactions/:id/refund` | amountPesewas, reason |
| GET | `/admin/refunds` | |
| PATCH | `/admin/refunds/:id` | action: approve|reject|complete |
| GET | `/admin/deliveries` | filters |
| POST | `/admin/messages/:id/retry-delivery` | |
| POST | `/admin/messages/:id/mark-delivered` | requires proof note |
| GET/POST | `/admin/collections` | |
| PATCH/DELETE | `/admin/collections/:id` | |
| GET/POST | `/admin/templates` | |
| PATCH/DELETE | `/admin/templates/:id` | |
| GET | `/admin/support/tickets` | |
| PATCH | `/admin/support/tickets/:id` | status, priority, assignedToId |
| POST | `/admin/support/tickets/:id/messages` | |
| GET | `/admin/reports/financial?from&to` | summary + CSV with `?format=csv` |
| GET | `/admin/audit-logs` | |
| GET/POST | `/admin/admins` | SUPER_ADMIN only |
| PATCH | `/admin/admins/:id` | SUPER_ADMIN only |
| GET/PATCH | `/admin/settings` | commissionRate, processingRate, limits, support email |

## Delivery processing

On verified payment: transaction SUCCESS → message PAYMENT_CONFIRMED → delivery PROCESSING → render message page (media URLs) → send SMS notification via configured provider → status SENT with provider ref → DELIVERED only from a delivery receipt. Every transition writes a DeliveryEvent and a notification. Failures set FAILED with a sanitised reason and stay retryable by admins.

## Simulation policy

Simulation must be visually explicit in the UI (`SIMULATED PAYMENT`, `SIMULATED DELIVERY`). Simulated transactions appear in admin but are excluded from real revenue reporting (filter or clearly badged).
