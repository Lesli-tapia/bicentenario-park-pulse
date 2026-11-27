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
