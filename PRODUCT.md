# BidUp Product Documentation

## Overview

BidUp is a pay-to-rank marketplace. A business enters its website, reviews the metadata preview, chooses a bid, and completes payment before the listing is published. Listings are ordered by their highest successful bid. The analytics page reports traffic, clicks, earned revenue, and recent bid activity.

## Architecture

- Next.js App Router with server route handlers.
- Prisma ORM with PostgreSQL.
- `prisma/schema.prisma` contains listings, bids, visits, click events, and webhook idempotency records.
- `lib/metadata.ts` fetches and parses title, description, and Open Graph image metadata server-side.
- `app/api/metadata` powers automatic form prefill.
- `app/api/payments/create-order` creates Cashfree orders without exposing secrets to the browser.
- `app/api/payments/webhook` verifies Cashfree HMAC signatures before accepting events.
- `.env.example` documents the required configuration.

## Environment setup

Copy `.env.example` to `.env.local` and fill in the values. Never commit `.env.local`, Cashfree secrets, or database credentials. Set `CASHFREE_ENV=sandbox` for testing and `CASHFREE_ENV=production` only after completing Cashfree production verification.

Run the Prisma client generation and database migration from your deployment or local environment after `DATABASE_URL` is configured:

```bash
pnpm prisma generate
pnpm prisma migrate dev --name init
```

For production, use a reviewed migration deployment process:

```bash
pnpm prisma migrate deploy
```

## Cashfree flow

1. The browser submits listing and bid details to a server route.
2. The server validates the listing URL, bid amount, and bidder email.
3. The server creates a Cashfree order using server-only credentials.
4. The browser uses the returned payment session ID with the Cashfree checkout SDK.
5. Cashfree calls the webhook route after payment state changes.
6. The webhook verifies `x-webhook-signature` using the timestamp plus raw body and updates the bid transactionally.
7. Only paid bids should publish or reorder a listing.

Before production launch, complete the remaining persistence wiring in the order route: create the pending Bid row before calling Cashfree, store `cashfreeOrderId`, enforce idempotency through `WebhookEvent`, and publish the listing only after a verified successful payment event.

## Metadata fetching

The URL field is debounced in the homepage. It calls `/api/metadata`, which normalizes the URL, allows only HTTP(S), limits the response size, applies an abort timeout, and extracts Open Graph, Twitter, and standard HTML metadata. Users can override fetched values manually. Production deployments should add SSRF protection with a DNS/IP allow-deny check and optionally a dedicated metadata worker if arbitrary public URLs are accepted at scale.

## Production checklist

- Configure PostgreSQL and run migrations.
- Implement the final Prisma writes in listing, bid, click, and webhook routes.
- Add Cashfree Checkout JS to the client payment step and use the returned session ID.
- Configure Cashfree webhook URL and verify a successful and failed payment.
- Add authentication or email verification for bidder ownership and listing management.
- Add rate limiting to metadata, bid, and payment endpoints.
- Add CSRF/origin checks for browser mutation routes.
- Add structured logging and error monitoring.
- Add a privacy policy, terms, refund policy, and payment support contact.
- Configure security headers and HTTPS in deployment.
- Test duplicate webhook delivery and payment retries.

## Current limitations

The UI includes local sample listings so the design remains usable without an integration. Replace those fixtures with Prisma queries before launch. The Cashfree routes validate and sign requests, but payment-gated listing publication must be connected to Prisma and the Cashfree client checkout before accepting real money.
