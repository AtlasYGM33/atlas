# Atlas Stripe donations

Atlas supports public one-time donations and monthly recurring donations through Stripe Checkout.

## Server configuration

Set these environment variables in the local server process and in the production hosting environment:

- `STRIPE_SECRET_KEY`: Stripe secret API key. Use an `sk_test_` key while testing.
- `STRIPE_WEBHOOK_SECRET`: signing secret for the Atlas webhook endpoint. This is a `whsec_` value.
  
Never prefix these values with `VITE_`, expose them to browser code, commit them, or place them in public repositories.

## Stripe webhook

Register this endpoint in Stripe:

`https://YOUR-ATLAS-DOMAIN/api/stripe/webhook`

Subscribe to these events:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `customer.subscription.deleted`
- `invoice.paid`
- `invoice.payment_failed`

Copy the endpoint's signing secret into `STRIPE_WEBHOOK_SECRET`. The webhook verifies Stripe's signature and timestamp before writing donation status to the database. Repeated deliveries are safe because records are upserted by Checkout Session ID.

## Local testing

1. Start Atlas with the Stripe test secret available in the Terminal environment.
2. In a second Terminal session, run Stripe CLI and forward events:

   `stripe listen --forward-to localhost:8080/api/stripe/webhook`

3. Copy the signing secret printed by Stripe CLI into the server's `STRIPE_WEBHOOK_SECRET` environment variable, then restart Atlas.
4. Visit `http://localhost:8080/support` and complete test checkouts using Stripe's documented test payment methods.
5. Confirm that the Stripe Dashboard shows the Checkout Session and, for monthly donations, a subscription. Confirm the local database has a corresponding row in `donations`.

## Behavior

- One-time donations use Stripe Checkout in `payment` mode.
- Monthly donations use Stripe Checkout in `subscription` mode with a monthly recurring Price created inline for the selected amount.
- Amounts are whole US dollars, from $1 through $10,000.
- Atlas stores the Checkout Session ID, amount, currency, frequency, status, Stripe customer/subscription/payment identifiers, donor email, and timestamps. It never stores card data.
- The public page does not require an Atlas account.
- The success page is a return message, not proof of payment; webhook events are the source of truth for recorded payment status.

## Before going live

Use Stripe test mode first. Configure the production secret key and a production webhook endpoint separately. Verify one-time payment, monthly subscription creation, failed payment, and subscription cancellation before enabling live donations. Review Stripe's fees, tax/reporting obligations, refund policy, and donor-facing disclosures for the organization operating Atlas.
