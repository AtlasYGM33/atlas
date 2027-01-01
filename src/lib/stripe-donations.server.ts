import { createHmac, timingSafeEqual } from "node:crypto";
import { getSql } from "@/lib/db";
import { donationFrequencyFromClientReference } from "@/lib/stripe-payment-links";

const STRIPE_API = "https://api.stripe.com/v1";
const SIGNATURE_TOLERANCE_SECONDS = 300;
const MAX_BODY_BYTES = 1024 * 1024;

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

export type DonationFrequency = "once" | "monthly";

export async function createDonationCheckout(input: {
  amountCents: number;
  frequency: DonationFrequency;
  origin: string;
}): Promise<string> {
  const secretKey = requiredEnv("STRIPE_SECRET_KEY");
  const amount = input.amountCents;
  if (!Number.isSafeInteger(amount) || amount < 100 || amount > 1_000_000) {
    throw new Error("Donation amount must be between $1 and $10,000.");
  }
  if (input.frequency !== "once" && input.frequency !== "monthly") {
    throw new Error("Choose a valid donation frequency.");
  }

  const origin = new URL(input.origin).origin;
  const form = new URLSearchParams();
  form.set("mode", input.frequency === "monthly" ? "subscription" : "payment");
  form.set("success_url", `${origin}/support?donation=success&session_id={CHECKOUT_SESSION_ID}`);
  form.set("cancel_url", `${origin}/support?donation=cancelled`);
  form.set("submit_type", input.frequency === "monthly" ? "subscribe" : "donate");
  form.set("billing_address_collection", "auto");
  form.set("line_items[0][quantity]", "1");
  form.set("line_items[0][price_data][currency]", "usd");
  form.set("line_items[0][price_data][unit_amount]", String(amount));
  form.set("line_items[0][price_data][product_data][name]", "Support Atlas");
  form.set("line_items[0][price_data][product_data][description]", "Support the public Atlas civic-information project.");
  form.set("metadata[atlas_donation]", "true");
  form.set("metadata[donation_frequency]", input.frequency);
  form.set("metadata[donation_amount_cents]", String(amount));

  if (input.frequency === "monthly") {
    form.set("line_items[0][price_data][recurring][interval]", "month");
    form.set("subscription_data[metadata][atlas_donation]", "true");
    form.set("subscription_data[metadata][donation_frequency]", "monthly");
  } else {
    form.set("payment_intent_data[metadata][atlas_donation]", "true");
    form.set("payment_intent_data[metadata][donation_frequency]", "once");
  }

  const response = await fetch(`${STRIPE_API}/checkout/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form,
  });
  const result = (await response.json()) as { url?: string; error?: { message?: string } };
  if (!response.ok || !result.url) {
    throw new Error(result.error?.message ?? "Stripe could not create a Checkout session.");
  }
  return result.url;
}

function verifyStripeSignature(payload: string, header: string, secret: string): boolean {
  const parts = header.split(",").map((part) => part.trim().split("=", 2));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  const signatures = parts.filter(([key]) => key === "v1").map(([, value]) => value);
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) return false;

  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (age > SIGNATURE_TOLERANCE_SECONDS) return false;

  const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`, "utf8").digest();
  return signatures.some((signature) => {
    if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
    const received = Buffer.from(signature, "hex");
    return received.length === expected.length && timingSafeEqual(received, expected);
  });
}

type StripeObject = Record<string, unknown>;
type StripeEvent = { id: string; type: string; data?: { object?: StripeObject } };

function stringId(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "id" in value && typeof value.id === "string") return value.id;
  return null;
}

function nullableString(value: unknown): string | null {
  return typeof value === "string" && value ? value : null;
}

export async function processStripeWebhook(payload: string, signature: string): Promise<void> {
  if (Buffer.byteLength(payload, "utf8") > MAX_BODY_BYTES) {
    throw new Error("Stripe webhook payload is too large.");
  }
  const secret = requiredEnv("STRIPE_WEBHOOK_SECRET");
  if (!verifyStripeSignature(payload, signature, secret)) {
    throw new Error("Invalid Stripe webhook signature.");
  }

  const event = JSON.parse(payload) as StripeEvent;
  if (!event.id || !event.type || !event.data?.object) {
    throw new Error("Malformed Stripe event.");
  }
  const object = event.data.object;
  const sql = await getSql();

  if (event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded" ||
      event.type === "checkout.session.async_payment_failed") {
    const sessionId = nullableString(object.id);
    const metadata = object.metadata && typeof object.metadata === "object"
      ? object.metadata as Record<string, unknown>
      : {};
    const clientReference = nullableString(object.client_reference_id);
    const paymentLinkFrequency = donationFrequencyFromClientReference(clientReference);
    const isAtlasDonation = metadata.atlas_donation === "true" || paymentLinkFrequency !== null;
    if (sessionId && isAtlasDonation) {
      const frequency = paymentLinkFrequency ??
        (metadata.donation_frequency === "monthly" ? "monthly" : "once");
      const amount = typeof object.amount_total === "number" ? object.amount_total : Number(metadata.donation_amount_cents);
      if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error("Malformed Atlas donation amount.");
      }
      const status =
        event.type === "checkout.session.async_payment_failed" ? "failed" :
        frequency === "monthly" && object.payment_status !== "unpaid" ? "active" :
        object.payment_status === "paid" ? "paid" : "pending";
      const customerDetails = object.customer_details && typeof object.customer_details === "object"
        ? object.customer_details as Record<string, unknown>
        : {};
      const customer = nullableString(object.customer);
      const subscription = stringId(object.subscription);
      const paymentIntent = stringId(object.payment_intent);
      const email = nullableString(customerDetails.email) ?? nullableString(object.customer_email);
      await sql.query(
        `insert into donations
          (checkout_session_id, stripe_customer_id, stripe_subscription_id,
           stripe_payment_intent_id, amount_total, currency, frequency, status,
           donor_email, last_payment_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,case when $8 in ('paid','active') then now() else null end)
         on conflict (checkout_session_id) do update set
           stripe_customer_id = excluded.stripe_customer_id,
           stripe_subscription_id = excluded.stripe_subscription_id,
           stripe_payment_intent_id = excluded.stripe_payment_intent_id,
           amount_total = excluded.amount_total,
           currency = excluded.currency,
           status = excluded.status,
           donor_email = excluded.donor_email,
           updated_at = now(),
           last_payment_at = coalesce(excluded.last_payment_at, donations.last_payment_at)`,
        [sessionId, customer, subscription, paymentIntent, amount, nullableString(object.currency) ?? "usd", frequency, status, email],
      );
    }
  } else if (event.type === "customer.subscription.deleted") {
    const subscriptionId = nullableString(object.id);
    if (subscriptionId) {
      await sql.query(
        "update donations set status = 'canceled', updated_at = now() where stripe_subscription_id = $1",
        [subscriptionId],
      );
    }
  } else if (event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
    const subscriptionId = stringId(object.subscription);
    if (subscriptionId) {
      const paid = event.type === "invoice.paid";
      await sql.query(
        `update donations set status = $2, updated_at = now(),
          last_payment_at = case when $2 = 'active' then now() else last_payment_at end
         where stripe_subscription_id = $1`,
        [subscriptionId, paid ? "active" : "failed"],
      );
    }
  }
}
