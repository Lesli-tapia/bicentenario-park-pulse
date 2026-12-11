import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getEvent, routeInstructions } from "@/parque/events";
import { illustratedRoutes } from "@/parque/illustrated-routes";
import { audioUrl, eventImageUrl, mapUrl } from "@/parque/media-runtime";

describe("auditorium destinations", () => {
  for (const [id, slug, steps] of [
    ["proyecto-1", "sintovia", 8],
    ["proyecto-2", "chulla-vida", 10],
    ["proyecto-3", "moverse-en-comunidad", 14],
  ] as const) {
    it(`${id} keeps its access identifier and uses the supplied recordings and shared maps`, () => {
      const event = getEvent(id);
      expect(event.id).toBe(id);
      expect(event.walkOnly).toBe(true);
      expect(event.walk).toBe(steps);
      expect(event.audio.available).toBe(true);
      expect(event.audio.route).toEqual([`ruta-${slug}`]);
      expect(event.audio.description).toBe(`descripcion-${slug}`);
      for (const clip of [event.audio.description, ...event.audio.route]) {
        expect(readFileSync(`public${audioUrl(clip)}`)).toEqual(
          readFileSync(`Referencias de diseño/Audios/audios eventos/${clip}.mp3`),
        );
      }
      expect(readFileSync(`public${eventImageUrl(id)}`).length).toBeGreaterThan(0);
      for (const layout of ["horizontal", "vertical"] as const) {
        expect(mapUrl(id, layout)).toBe(`/parque/maps/auditorio-${layout}.png`);
        expect(illustratedRoutes[id]![layout].path).toMatch(/^M/);
      }
      const directions = routeInstructions("information", event);
      expect(directions.join(" ")).toContain("A nuestro ritmo");
      expect(routeInstructions("proyecto-2", event)).toEqual(directions);
    });
  }
  it("uses distinct paths for each destination in both map compositions", () => {
    for (const layout of ["horizontal", "vertical"] as const)
      expect(
        new Set([1, 2, 3].map((n) => illustratedRoutes[`proyecto-${n}`]![layout].path)).size,
      ).toBe(3);
  });
});
