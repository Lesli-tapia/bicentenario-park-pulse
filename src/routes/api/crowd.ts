import { createFileRoute } from "@tanstack/react-router";
import { ingestCrowd, readCrowd } from "@/lib/crowd.server";

// Crowd level for the event screen (GET, no personal data) and detector ingest (POST, token required).
export const Route = createFileRoute("/api/crowd")({
  server: {
    handlers: {
      GET: async () => {
        const snapshot = await readCrowd(process.env["CROWD_API_URL"]);
        if (!snapshot) return new Response(null, { status: 503 });
        return Response.json(snapshot, { headers: { "Cache-Control": "no-store" } });
      },
      POST: async ({ request }) => ingestCrowd(request),
    },
  },
});
