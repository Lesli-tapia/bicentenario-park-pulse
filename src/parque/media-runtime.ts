export * from "./media";
import type { Category } from "./events";
import { eventImageUrl as uploadedEventImageUrl } from "./media";

const projectImages: Record<string, string | undefined> = {
  "proyecto-1": "/parque/projects/sintovia.jpg",
  "proyecto-2": "/parque/projects/chulla-vida.jpg",
  "proyecto-3": "/parque/projects/movilidad-en-comunidad.jpeg",
};
export const eventImageUrl = (id: string): string | undefined =>
  id in projectImages ? projectImages[id] : uploadedEventImageUrl(id);
export const projectImageStyle = (id: string) =>
  id === "proyecto-1"
    ? { objectFit: "contain" as const, objectPosition: "center" }
    : id === "proyecto-2" || id === "proyecto-3"
      ? { objectFit: "contain" as const, objectPosition: "center" }
      : undefined;

// Hand-maintained overrides for original reference files. The generated catalog stays intact.
export const audioUrl = (clip: string): string => `/parque/audio/${clip}.mp3`;
export const userMarkerUrl = "/parque/icons/Icono de_tu estas aqui.svg";
const categories: Record<Category, string> = {
  Cultural: "Evento cultural.svg",
  Social: "Evento social.svg",
  Musical: "Evento musical.svg",
};
export const categoryIconUrl = (category: Category): string =>
  `/parque/icons/${categories[category]}`;
export const mapUrl = (id: string, layout: "horizontal" | "vertical"): string =>
  id.startsWith("proyecto-")
    ? `/parque/maps/auditorio-${layout}.png`
    : `/parque/maps/${id}-${layout}.${layout === "horizontal" ? "jpg" : "png"}`;
