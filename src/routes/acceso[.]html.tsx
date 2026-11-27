import { createFileRoute, redirect } from "@tanstack/react-router";

// Keeps the original /acceso.html address working.
export const Route = createFileRoute("/acceso.html")({
  beforeLoad: () => {
    throw redirect({ to: "/acceso" });
  },
});
