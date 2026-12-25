import { createFileRoute } from "@tanstack/react-router";
import { processStripeWebhook } from "@/lib/stripe-donations.server";

export const Route = createFileRoute("/api/stripe/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const signature = request.headers.get("stripe-signature");
        if (!signature) return new Response("Missing Stripe signature.", { status: 400 });

        const payload = await request.text();
        try {
          await processStripeWebhook(payload, signature);
          return Response.json({ received: true });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Webhook processing failed.";
          if (message.includes("Invalid Stripe webhook signature")) {
            return new Response("Invalid signature.", { status: 400 });
          }
          console.error("[donations] webhook processing failed:", message);
          return new Response("Webhook processing failed.", { status: 500 });
        }
      },
    },
  },
});
