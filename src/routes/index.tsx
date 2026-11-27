import { createFileRoute } from "@tanstack/react-router";
import { ParqueApp } from "@/parque/ParqueApp";

const title = "Parque Bicentenario · Constelaciones";
const description =
  "Guía móvil del Parque Bicentenario: descubre los eventos, sigue la ruta en el mapa o solicita transporte y valora tu visita.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ParqueApp,
});
