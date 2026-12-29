import { createFileRoute } from "@tanstack/react-router";
import {
  createArchiveRequest,
  getArchiveRequestStatus,
  isArchiveRole,
} from "@/lib/archive-requests.server";

export const Route = createFileRoute("/api/archive-requests")({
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
          return Response.json({ error: "Invalid archive request." }, { status: 400 });
        }
        const data = body as Record<string, unknown>;
        if (data.action === "status") {
          if (typeof data.receiptCode !== "string") {
            return Response.json({ error: "Enter a valid receipt code." }, { status: 400 });
          }
          const result = await getArchiveRequestStatus(data.receiptCode.trim());
          if (!result) {
            return Response.json({ error: "No request matches that receipt code." }, { status: 404 });
          }
          return Response.json(result);
        }
        if (data.action !== "create") {
          return Response.json({ error: "Choose a valid archive request action." }, { status: 400 });
        }
        if (
          typeof data.institution !== "string" ||
          typeof data.email !== "string" ||
          !isArchiveRole(data.role)
        ) {
          return Response.json({ error: "Enter a valid institution, work email, and role." }, { status: 400 });
        }

        try {
          const result = await createArchiveRequest({
            institution: data.institution,
            email: data.email,
            role: data.role,
          });
          return Response.json({ ...result, status: "received" }, { status: 201 });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unable to save the request.";
          if (!message.includes("valid institution")) {
            console.error("[archive] request persistence failed:", message);
          }
          return Response.json(
            { error: message.includes("valid institution") ? message : "Unable to save the request. Please try again." },
            { status: message.includes("valid institution") ? 400 : 503 },
          );
        }
      },
    },
  },
});
