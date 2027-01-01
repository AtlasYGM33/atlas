import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Heart, ShieldCheck } from "lucide-react";
import { stripeDonationPaymentLink, type DonationFrequency } from "@/lib/stripe-payment-links";

export const Route = createFileRoute("/support")({
  component: SupportPage,
});

const PRESETS = [5, 10, 25, 50, 100];

function SupportPage() {
  const [amount, setAmount] = useState("10");
  const [frequency, setFrequency] = useState<DonationFrequency>("monthly");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const paymentLink = stripeDonationPaymentLink(
    frequency === "monthly"
      ? import.meta.env.VITE_STRIPE_DONATION_MONTHLY_URL
      : import.meta.env.VITE_STRIPE_DONATION_ONCE_URL,
    frequency,
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("donation") === "success") {
      setNotice("Thank you for supporting Atlas. Stripe has returned you to Atlas; your payment confirmation is being processed.");
    } else if (params.get("donation") === "cancelled") {
      setNotice("Your checkout was canceled. No donation was submitted.");
    }
  }, []);

  async function donate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const dollars = Number(amount);
    if (!Number.isFinite(dollars) || !Number.isInteger(dollars) || dollars < 1 || dollars > 10000) {
      setError("Enter a whole-dollar amount between $1 and $10,000.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountCents: dollars * 100, frequency }),
      });
      const result = await response.json() as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error ?? "Checkout could not be started.");
      window.location.assign(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout could not be started. Please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0b0c0f] px-5 py-8 text-[#f3f1ea] sm:px-8">
      <div className="mx-auto max-w-2xl">
        <Link to="/" className="mb-12 inline-flex items-center gap-2 text-sm text-[#9b9a94] hover:text-white">
          <ArrowLeft size={16} /> Back to Atlas
        </Link>

        <div className="mb-8">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#343a40] bg-[#171b20] text-[#d58b7d]">
            <Heart size={20} />
          </div>
          <p className="mb-2 text-xs uppercase tracking-[0.2em] text-[#9b9a94]">Support independent civic information</p>
          <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">Help keep Atlas moving.</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-[#b5b3ac]">
            Atlas maps the government that applies to people and places. Your contribution helps support the work of maintaining and improving this public resource.
          </p>
        </div>

        {notice ? <p role="status" className="mb-5 rounded-xl border border-[#52695d] bg-[#152019] p-4 text-sm leading-6">{notice}</p> : null}
        {error ? <p role="alert" className="mb-5 rounded-xl border border-[#8b4a42] bg-[#261614] p-4 text-sm">{error}</p> : null}

        <form onSubmit={donate} className="rounded-2xl border border-[#30353b] bg-[#121418] p-5 sm:p-7">
          <fieldset disabled={busy}>
            <legend className="mb-4 text-sm font-medium text-[#e8e5dc]">Choose your contribution</legend>

            <div className="mb-6 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {PRESETS.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAmount(String(value))}
                  aria-pressed={amount === String(value)}
                  className={`rounded-xl border px-3 py-3 text-sm font-medium transition ${amount === String(value) ? "border-[#d58b7d] bg-[#33201e] text-white" : "border-[#343a40] bg-[#191d22] text-[#c8c5bd] hover:border-[#68716c]"}`}
                >
                  ${value}
                </button>
              ))}
            </div>

            <label className="mb-2 block text-sm text-[#c8c5bd]" htmlFor="donation-amount">Or enter an amount (USD)</label>
            <div className="mb-6 flex items-center rounded-xl border border-[#343a40] bg-[#0d0f12] px-4">
              <span className="text-[#9b9a94]">$</span>
              <input
                id="donation-amount"
                type="number"
                min="1"
                max="10000"
                step="1"
                inputMode="numeric"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="w-full bg-transparent px-3 py-3 text-lg text-white outline-none"
                required
              />
              <span className="text-xs text-[#777a7b]">USD</span>
            </div>

            <p className="mb-3 text-sm font-medium text-[#e8e5dc]">How often?</p>
            <div className="mb-7 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFrequency("once")}
                aria-pressed={frequency === "once"}
                className={`rounded-xl border px-4 py-3 text-sm ${frequency === "once" ? "border-[#d58b7d] bg-[#33201e] text-white" : "border-[#343a40] bg-[#191d22] text-[#c8c5bd]"}`}
              >
                One time
              </button>
              <button
                type="button"
                onClick={() => setFrequency("monthly")}
                aria-pressed={frequency === "monthly"}
                className={`rounded-xl border px-4 py-3 text-sm ${frequency === "monthly" ? "border-[#d58b7d] bg-[#33201e] text-white" : "border-[#343a40] bg-[#191d22] text-[#c8c5bd]"}`}
              >
                Monthly
              </button>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d58b7d] px-5 py-4 font-semibold text-[#17100f] transition hover:bg-[#e2a092] disabled:cursor-wait disabled:opacity-60"
            >
              <Heart size={17} /> {busy ? "Connecting to Stripe…" : frequency === "monthly" ? `Give $${amount || "—"} monthly` : `Donate $${amount || "—"}`}
            </button>
          </fieldset>
          <p className="mt-4 flex items-center justify-center gap-2 text-xs leading-5 text-[#8f918e]">
            <ShieldCheck size={14} /> Secure checkout powered by Stripe. Atlas never receives your card number.
          </p>
        </form>

        <div className="mt-5 rounded-xl border border-[#30353b] bg-[#121418] p-4">
          <p className="text-sm font-medium text-[#e8e5dc]">Prefer Stripe’s hosted Payment Link?</p>
          <p className="mt-1 text-xs leading-5 text-[#9b9a94]">
            This optional link uses the amount configured in Stripe, not the amount entered above. One-time links can let you choose an amount; recurring links use a fixed monthly amount.
          </p>
          {paymentLink ? (
            <a
              href={paymentLink}
              className="mt-3 inline-flex rounded-lg border border-[#68716c] px-3 py-2 text-sm text-[#e8e5dc] transition hover:border-[#d58b7d] hover:text-white"
            >
              Open Stripe Payment Link
            </a>
          ) : (
            <p className="mt-3 text-xs text-[#8f918e]">Hosted Payment Link is not configured.</p>
          )}
        </div>

        <p className="mt-6 text-center text-xs leading-5 text-[#777a7b]">
          Monthly contributions are recurring subscriptions and can be canceled through Stripe&apos;s customer support process. Atlas does not represent that contributions are tax-deductible.
        </p>
      </div>
    </main>
  );
}
