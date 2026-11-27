// Crowd ("afluencia") rules shared by the server endpoint and the app.
export const crowdThresholds = { lowMax: 5, mediumMax: 15 } as const;
export const crowdEventId = "festival-flores";

export type CrowdLevel = "baja" | "media" | "alta";

export interface CrowdSnapshot {
  event_id: string;
  count: number | null;
  level: CrowdLevel | null;
  source: string;
  stale: boolean;
  observed_at: number | null;
}

export function crowdLevel(count: number): CrowdLevel {
  if (count <= crowdThresholds.lowMax) return "baja";
  if (count <= crowdThresholds.mediumMax) return "media";
  return "alta";
}

const simulatedCounts = [8, 1, 18, 7] as const;

/** Demo values that rotate every 8 seconds, the same for every visitor. */
export function simulatedSnapshot(nowMs: number): CrowdSnapshot {
  const count = simulatedCounts[Math.floor(nowMs / 8000) % simulatedCounts.length] ?? 8;
  return {
    event_id: crowdEventId,
    count,
    level: crowdLevel(count),
    source: "simulation",
    stale: false,
    observed_at: nowMs / 1000,
  };
}

// --- detector readings -----------------------------------------------------
/** A reading older than this many seconds is no longer shown as the live level. */
export const crowdStaleSeconds = 10;
/** Event names the detector may send; the second is the name used by the original bridge. */
const acceptedEventIds: readonly string[] = [crowdEventId, "evento-principal"];

export interface CrowdReading {
  count: number;
  /** Unix time in seconds (UTC). */
  observedAt: number;
}

/** Validates what the detector sent. Returns null when it is invalid, too old or from the future. */
export function parseReading(payload: unknown, nowMs: number): CrowdReading | null {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) return null;
  const data = payload as Record<string, unknown>;
  const count = data["count"];
  if (typeof count !== "number" || !Number.isInteger(count) || count < 0 || count > 100000)
    return null;
  const eventId = data["event_id"] ?? crowdEventId;
  if (typeof eventId !== "string" || !acceptedEventIds.includes(eventId)) return null;
  const now = nowMs / 1000;
  const observedAt = data["observed_at"] ?? now;
  if (typeof observedAt !== "number" || !Number.isFinite(observedAt)) return null;
  if (observedAt > now + 5 || now - observedAt > crowdStaleSeconds) return null;
  return { count, observedAt };
}

/** What visitors see: the detector's count while it is fresh, otherwise "not available". */
export function detectorSnapshot(reading: CrowdReading | null, nowMs: number): CrowdSnapshot {
  const fresh = reading !== null && nowMs / 1000 - reading.observedAt <= crowdStaleSeconds;
  return {
    event_id: crowdEventId,
    count: fresh ? reading.count : null,
    level: fresh ? crowdLevel(reading.count) : null,
    source: fresh ? "detector" : "unavailable",
    stale: !fresh,
    observed_at: reading?.observedAt ?? null,
  };
}
