import { createFileRoute, redirect } from "@tanstack/react-router";

// The original app also answered at /mapa with the same screen.
export const Route = createFileRoute("/mapa")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
