import { createFileRoute } from "@tanstack/react-router";
import { ingestCrowd } from "@/lib/crowd.server";

// Detector ingest address that stays reachable if the published app is ever put behind sign-in.
// The caller is verified by the CROWD_WRITE_TOKEN bearer token inside ingestCrowd.
export const Route = createFileRoute("/api/public/crowd")({
  server: {
    handlers: {
      POST: async ({ request }) => ingestCrowd(request),
    },
  },
});
