import { createFileRoute } from "@tanstack/react-router";
import { readCrowd } from "@/lib/crowd.server";

// Public, read-only crowd level for the event screen. Returns no personal data.
export const Route = createFileRoute("/api/crowd")({
  server: {
    handlers: {
      GET: async () => {
        const snapshot = await readCrowd(process.env["CROWD_API_URL"]);
        if (!snapshot) return new Response(null, { status: 503 });
        return Response.json(snapshot, { headers: { "Cache-Control": "no-store" } });
      },
    },
  },
});
