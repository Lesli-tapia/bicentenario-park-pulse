import { createFileRoute } from "@tanstack/react-router";
import { readRecommendations, saveRecommendation } from "@/lib/recommendations.server";

// Visitors' shared opinions: totals per event (GET) and one anonymous opinion per visit (POST).
// No sign-in exists in this app, so every opinion is validated against the event's own rules.
export const Route = createFileRoute("/api/recommendations")({
  server: {
    handlers: {
      GET: async ({ request }) => readRecommendations(new URL(request.url).searchParams.get("event")),
      POST: async ({ request }) => saveRecommendation(request),
    },
  },
});
