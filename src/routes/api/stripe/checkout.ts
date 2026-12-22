import { createFileRoute } from "@tanstack/react-router";
import { createDonationCheckout } from "@/lib/stripe-donations.server";

export const Route = createFileRoute("/api/stripe/checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const origin = new URL(request.url).origin;
        const requestOrigin = request.headers.get("origin");
        if (requestOrigin && requestOrigin !== origin) {
          return Response.json({ error: "Cross-origin requests are not accepted." }, { status: 403 });
        }

        let body: unknown;
        try {
          const raw = await request.text();
          if (raw.length > 4096) return Response.json({ error: "Request is too large." }, { status: 413 });
          body = JSON.parse(raw);
        } catch {
          return Response.json({ error: "Invalid request body." }, { status: 400 });
        }

        if (!body || typeof body !== "object") {
          return Response.json({ error: "Invalid donation request." }, { status: 400 });
        }
        const data = body as Record<string, unknown>;
        if (typeof data.amountCents !== "number" ||
            !Number.isSafeInteger(data.amountCents) ||
            (data.frequency !== "once" && data.frequency !== "monthly")) {
          return Response.json({ error: "Choose a valid amount and donation frequency." }, { status: 400 });
        }

        try {
          const url = await createDonationCheckout({
            amountCents: data.amountCents,
            frequency: data.frequency,
            origin,
          });
          return Response.json({ url });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unable to start checkout.";
          console.error("[donations] checkout creation failed:", message);
          return Response.json(
            { error: message.includes("not configured") ? "Donations are not configured yet." : "Stripe could not start checkout. Please try again." },
            { status: 503 },
          );
        }
      },
    },
  },
});
