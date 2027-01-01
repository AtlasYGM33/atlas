import assert from "node:assert/strict";
import test from "node:test";
import {
  donationFrequencyFromClientReference,
  stripeDonationPaymentLink,
} from "./stripe-payment-links.ts";

test("adds a stable one-time donation reference to the Payment Link", () => {
  assert.equal(
    stripeDonationPaymentLink("https://buy.stripe.com/test_once", "once"),
    "https://buy.stripe.com/test_once?client_reference_id=atlas-donation-once",
  );
});

test("preserves Payment Link options and marks monthly donations", () => {
  assert.equal(
    stripeDonationPaymentLink("https://buy.stripe.com/monthly?prefilled_email=a%40b.com", "monthly"),
    "https://buy.stripe.com/monthly?prefilled_email=a%40b.com&client_reference_id=atlas-donation-monthly",
  );
});

test("rejects missing, malformed, and insecure Payment Link URLs", () => {
  assert.equal(stripeDonationPaymentLink(undefined, "once"), null);
  assert.equal(stripeDonationPaymentLink("not a url", "once"), null);
  assert.equal(stripeDonationPaymentLink("http://buy.stripe.com/test", "once"), null);
  assert.equal(stripeDonationPaymentLink("https://user:pass@buy.stripe.com/test", "once"), null);
});

test("recognizes only Atlas Payment Link references", () => {
  assert.equal(donationFrequencyFromClientReference("atlas-donation-once"), "once");
  assert.equal(donationFrequencyFromClientReference("atlas-donation-monthly"), "monthly");
  assert.equal(donationFrequencyFromClientReference("other-reference"), null);
});
