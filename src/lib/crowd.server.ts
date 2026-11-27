import { z } from "zod";
import { crowdEventId, crowdLevel, simulatedSnapshot, type CrowdSnapshot } from "./crowd";

const upstreamSchema = z.object({
  event_id: z.string().max(80).optional(),
  count: z.number().int().min(0).max(100000).nullable(),
  level: z.enum(["baja", "media", "alta"]).nullable().optional(),
  source: z.string().max(40).optional(),
  stale: z.boolean().optional(),
  observed_at: z.number().nullable().optional(),
});

export function normalizeUpstream(data: unknown): CrowdSnapshot | null {
  const parsed = upstreamSchema.safeParse(data);
  if (!parsed.success) return null;
  const { count, level, source, stale, observed_at, event_id } = parsed.data;
  return {
    event_id: event_id ?? crowdEventId,
    count,
    level: count === null ? null : (level ?? crowdLevel(count)),
    source: source ?? "detector",
    stale: stale ?? false,
    observed_at: observed_at ?? null,
  };
}

/** Reads the people-counter bridge when CROWD_API_URL is set, otherwise returns demo values. */
export async function readCrowd(upstreamUrl: string | undefined): Promise<CrowdSnapshot | null> {
  if (!upstreamUrl) return simulatedSnapshot(Date.now());
  try {
    const url = new URL(upstreamUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) return null;
    return normalizeUpstream(await response.json());
  } catch {
    console.error("Crowd upstream unavailable");
    return null;
  }
}
