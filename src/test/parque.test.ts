import qrcode from "qrcode-generator";
import { describe, expect, it } from "vitest";

import { crowdLevel, detectorSnapshot, parseReading, simulatedSnapshot } from "@/lib/crowd";
import { normalizeUpstream } from "@/lib/crowd.server";
import {
  accessEvents,
  accessLink,
  linkedEvent,
  publicAddress,
  PUBLISHED_ADDRESS,
} from "@/parque/access-link";
import { mainTags, summarize, validateReview } from "@/parque/review-model";
import { qrModules, qrPngScale, qrSvg } from "@/parque/qr-export";
import { config, mainEvent, recommendations } from "@/parque/config";
import { events, routeNodes } from "@/parque/events";
import { journey, route } from "@/parque/route";
import { phaseAt, routeDuration, segmentAt } from "@/parque/timeline";

describe("visitor journey timing", () => {
  it("transport: QR for 8 s, verified for 6 s, arrival, then rating after 8 s", () => {
    expect(phaseAt("ride", 7999, 0, config)).toBe("waiting");
    expect(phaseAt("ride", 8000, 0, config)).toBe("verified");
    expect(phaseAt("ride", 13999, 0, config)).toBe("verified");
    expect(phaseAt("ride", 14000, 0, config)).toBe("arrived");
    expect(phaseAt("ride", 22000, 0, config)).toBe("rating");
  });

  it("walk: route and audio share duration, 3 s pause, arrival, rating after 8 s", () => {
    const d = [3000, 4000, 3000, 4000, 3000];
    const total = routeDuration(d, 600);
    expect(total).toBe(19400);
    expect(segmentAt(1000, d, 600)).toEqual({ index: 0, offset: 1000, gap: false });
    expect(segmentAt(3200, d, 600)?.gap).toBe(true);
    expect(segmentAt(4000, d, 600)).toEqual({ index: 1, offset: 400, gap: false });
    expect(segmentAt(total, d, 600)).toBeNull();
    expect(phaseAt("walk", total + 2999, total, config)).toBe("walking");
    expect(phaseAt("walk", total + 3000, total, config)).toBe("arrived");
    expect(phaseAt("walk", total + 11000, total, config)).toBe("rating");
  });
});

describe("events and routes", () => {
  it("has seven destinations, six of them recommendations, on shared map coordinates", () => {
    expect(events.length).toBe(7);
    expect(new Set(events.map((e) => e.id)).size).toBe(7);
    expect(recommendations.length).toBe(6);
    expect(recommendations[0]?.name).toMatch(/Cultura/);
    expect(route.start[0]).toBeLessThan(route.width);
    expect(route.end[1]).toBeLessThan(route.height);
  });

  it("gives every destination a category, six reasons and labels taken from them", () => {
    for (const e of events) {
      expect(["Cultural", "Social", "Musical"]).toContain(e.category);
      expect(e.recommendationOptions.length).toBe(6);
      expect(e.tags.every((t) => e.recommendationOptions.includes(t))).toBe(true);
    }
    const projects = events.slice(4);
    expect(projects.map((e) => e.name)).toEqual([
      "Sintovía",
      "Chulla Vida",
      "Movilidad en comunidad",
    ]);
    for (const e of projects)
      expect(e).toMatchObject({
        initialRating: null,
        category: "Social",
        crowdSource: "simulation",
        provisional: false,
        walkOnly: true,
      });
  });

  it("connects every origin and destination in both directions", () => {
    for (const e of events) {
      const projectAudio = {
        "proyecto-1": "sintovia",
        "proyecto-2": "chulla-vida",
        "proyecto-3": "moverse-en-comunidad",
      };
      expect(e.audio.route).toEqual([
        "ruta-" + (projectAudio[e.id as keyof typeof projectAudio] ?? e.id),
      ]);
      for (const origin of Object.keys(routeNodes)) {
        const forward = journey(origin, e.id);
        const back = journey(e.id, origin);
        expect(forward.start).toEqual(back.end);
        expect(forward.end).toEqual(back.start);
        expect(forward.path).toMatch(/^M/);
        expect(forward.start.every(Number.isFinite)).toBe(true);
      }
    }
  });
});

describe("QR codes", () => {
  it("keeps the anonymous transport request data", () => {
    const qr = qrcode(0, "M");
    qr.addData(
      JSON.stringify({ id: "request-test", event: mainEvent.id, session: "anon", demo: true }),
    );
    qr.make();
    expect(qr.getModuleCount()).toBeGreaterThan(20);
    expect(qr.createSvgTag()).toMatch(/<svg/);
  });

  it("builds the access link and rejects local-only addresses", () => {
    expect(accessLink("https://parque.example.com")).toBe(
      "https://parque.example.com/?evento=festival-flores#evento",
    );
    expect(accessLink("http://localhost:8080")).toBeNull();
    expect(accessLink("http://127.0.0.1:8080")).toBeNull();
    expect(accessLink("ftp://parque.example.com")).toBeNull();
    expect(accessLink("no es una dirección")).toBeNull();
  });

  it("offers access codes only for the three projects", () => {
    expect(accessEvents.map((e) => e.id)).toEqual(["proyecto-1", "proyecto-2", "proyecto-3"]);
  });

  it("builds one access link per destination that opens its description", () => {
    for (const id of events.map((e) => e.id)) {
      const link = accessLink("https://parque.example.com/acceso?x=1", id);
      expect(link).toBe(`https://parque.example.com/acceso?evento=${id}#evento`);
      const url = new URL(link ?? "");
      expect(linkedEvent(url.search, url.hash)).toBe(id);
    }
    expect(accessLink("https://parque.example.com", "otro-evento")).toBeNull();
  });

  it("only treats a known event on the description screen as an access link", () => {
    expect(linkedEvent("?evento=musica-en-vivo", "")).toBe("musica-en-vivo");
    expect(linkedEvent("?evento=musica-en-vivo&demo=1", "#evento")).toBe("musica-en-vivo");
    expect(linkedEvent("?evento=musica-en-vivo", "#ruta")).toBeNull();
    expect(linkedEvent("?evento=otro-evento", "#evento")).toBeNull();
    expect(linkedEvent("", "#evento")).toBeNull();
  });

  it("uses the public address instead of a preview or local one", () => {
    expect(publicAddress("https://parque.example.com")).toBe("https://parque.example.com");
    expect(publicAddress("http://192.168.1.10:8080")).toBe("http://192.168.1.10:8080");
    expect(publicAddress(PUBLISHED_ADDRESS)).toBe(PUBLISHED_ADDRESS);
    for (const origin of [
      "http://localhost:8080",
      "https://id-preview--3ff8b7f0-0fc8-478c-9e2a-b54982e05316.lovable.app",
      "https://preview--bicentenario-park-pulse.lovable.app",
      "https://3ff8b7f0-0fc8-478c-9e2a-b54982e05316.lovableproject.com",
    ])
      expect(publicAddress(origin)).toBe(PUBLISHED_ADDRESS);
  });

  it("exports print-ready codes: white background, quiet zone, at least 2048 px", async () => {
    const modules = await qrModules("https://parque.example.com/?evento=memorias-quito#evento");
    const n = modules.length;
    const svg = qrSvg(modules);
    expect(svg).toContain(`viewBox="0 0 ${n + 8} ${n + 8}"`);
    expect(svg).toContain(`<rect width="${n + 8}" height="${n + 8}" fill="#ffffff"/>`);
    expect(svg).toContain("M4 4h1v1h-1z");
    expect(qrPngScale(n) * (n + 8)).toBeGreaterThanOrEqual(2048);
  });
});

describe("crowd level", () => {
  it("is baja up to 5 people, media up to 15, alta above", () => {
    const cases = [
      [0, "baja"],
      [5, "baja"],
      [6, "media"],
      [15, "media"],
      [16, "alta"],
    ] as const;
    for (const [count, level] of cases) expect(crowdLevel(count)).toBe(level);
  });

  it("simulation gives the same value to everyone and rotates every 8 seconds", () => {
    expect(simulatedSnapshot(0).count).toBe(8);
    expect(simulatedSnapshot(7999).count).toBe(8);
    expect(simulatedSnapshot(8000).count).toBe(1);
    expect(simulatedSnapshot(16000)).toMatchObject({
      count: 18,
      level: "alta",
      source: "simulation",
    });
  });

  it("rejects invalid detector counts and fills in the level", () => {
    for (const count of [true, -1, 2.5, "3"]) expect(normalizeUpstream({ count })).toBeNull();
    expect(normalizeUpstream({ count: 3 })).toMatchObject({
      count: 3,
      level: "baja",
      source: "detector",
    });
    expect(normalizeUpstream({ count: null })).toMatchObject({ count: null, level: null });
  });

  it("accepts only valid, current detector readings", () => {
    const now = 1_800_000_000_000;
    const t = now / 1000;
    for (const count of [true, -1, 2.5, "3", null, 100001])
      expect(parseReading({ count }, now)).toBeNull();
    expect(parseReading({ count: 3 }, now)).toEqual({ count: 3, observedAt: t });
    expect(parseReading({ count: 3, observed_at: t - 10 }, now)).not.toBeNull();
    expect(parseReading({ count: 3, observed_at: t - 100 }, now)).toBeNull();
    expect(parseReading({ count: 3, observed_at: t + 6 }, now)).toBeNull();
    expect(parseReading({ count: 3, event_id: "otro-evento" }, now)).toBeNull();
    expect(parseReading([3], now)).toBeNull();
  });

  it("shows the detector count while fresh and 'not available' after 10 seconds", () => {
    const now = 1_800_000_000_000;
    const reading = { count: 16, observedAt: now / 1000 };
    expect(detectorSnapshot(reading, now + 10_000)).toMatchObject({
      count: 16,
      level: "alta",
      source: "detector",
      stale: false,
    });
    expect(detectorSnapshot(reading, now + 10_001)).toMatchObject({
      count: null,
      level: null,
      source: "unavailable",
      stale: true,
    });
    expect(detectorSnapshot(null, now)).toMatchObject({ count: null, level: null });
  });
});

describe("visitor opinions", () => {
  const project = events.find((e) => e.id === "proyecto-1")!;
  const row = (id = "test-1", extra: Record<string, unknown> = {}) => ({
    id,
    session: "anonymous",
    visit: id,
    event: project.id,
    rating: 4,
    recommend: true,
    tags: ["Útil", "Informativo"],
    at: new Date().toISOString(),
    ...extra,
  });

  it("shows the two most voted reasons, keeping the event's own order on a tie", () => {
    expect(mainTags(project)).toEqual(["Innovador", "Interesante"]);
    expect(mainTags(project, { Útil: 1 })).toEqual(["Útil", "Innovador"]);
    expect(mainTags(project, { Innovador: 5, Útil: 8, Interesante: 3, Informativo: 6 })).toEqual([
      "Útil",
      "Informativo",
    ]);
    expect(mainTags(project, { Informativo: 3, Útil: 3 })).toEqual(["Útil", "Informativo"]);
  });

  it("averages only this event's stars and counts each reason once per opinion", () => {
    const r = summarize(project, [
      row("a", { tags: ["Útil", "Útil"] }),
      row("b", { event: "proyecto-2" }),
    ]);
    expect(r.frequencies["Útil"]).toBe(1);
    expect(r.ratingCount).toBe(1);
    expect(r.average).toBe(4);
    expect(summarize(project, []).average).toBeNull();
  });

  it("rejects another destination, foreign reasons, bad stars, reasons without recommending and bad identifiers", () => {
    for (const extra of [
      { event: "otro" },
      { tags: ["Tranquilo"] },
      { rating: 0 },
      { rating: true },
      { rating: 6 },
      { recommend: false },
      { session: "<script>" },
      { at: "ayer" },
    ])
      expect(() => validateReview(row("x", extra), project)).toThrow();
    expect(validateReview(row("a", { tags: ["Útil", "Útil"] }), project).tags).toEqual(["Útil"]);
  });
});
