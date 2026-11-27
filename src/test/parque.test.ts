import qrcode from "qrcode-generator";
import { describe, expect, it } from "vitest";

import { crowdLevel, detectorSnapshot, parseReading, simulatedSnapshot } from "@/lib/crowd";
import { normalizeUpstream } from "@/lib/crowd.server";
import { accessLink } from "@/parque/access-link";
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
  it("has four events, three of them recommendations, on shared map coordinates", () => {
    expect(events.length).toBe(4);
    expect(new Set(events.map((e) => e.id)).size).toBe(4);
    expect(recommendations.length).toBe(3);
    expect(recommendations[0]?.name).toMatch(/Cultura/);
    expect(route.start[0]).toBeLessThan(route.width);
    expect(route.end[1]).toBeLessThan(route.height);
  });

  it("connects every origin and destination in both directions", () => {
    for (const e of events) {
      expect(e.audio.route.length).toBe(5);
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
