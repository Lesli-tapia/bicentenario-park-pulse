import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import {
  crowdEventId,
  crowdLevel,
  detectorSnapshot,
  parseReading,
  type CrowdReading,
  type CrowdSnapshot,
} from "./crowd";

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

/** Public read-only client for the latest reading (the table allows anonymous reads). */
function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

async function storedReading(): Promise<CrowdReading | null> {
  const { data, error } = await publicClient()
    .from("crowd_readings")
    .select("count, observed_at")
    .eq("event_id", crowdEventId)
    .maybeSingle();
  if (error) throw new Error("Crowd reading unavailable");
  return data ? { count: data.count, observedAt: Date.parse(data.observed_at) / 1000 } : null;
}

/** Latest detector count; reads an external bridge instead when CROWD_API_URL is set. */
export async function readCrowd(upstreamUrl: string | undefined): Promise<CrowdSnapshot | null> {
  try {
    if (!upstreamUrl) return detectorSnapshot(await storedReading(), Date.now());
    const url = new URL(upstreamUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) return null;
    return normalizeUpstream(await response.json());
  } catch {
    console.error("Crowd source unavailable");
    return null;
  }
}

function sameToken(given: string, expected: string): boolean {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Detector ingest: POST with "Authorization: Bearer <CROWD_WRITE_TOKEN>" and {count, event_id?, observed_at?}. */
export async function ingestCrowd(request: Request): Promise<Response> {
  const token = process.env["CROWD_WRITE_TOKEN"];
  const given = request.headers.get("authorization") ?? "";
  if (!token || !sameToken(given, "Bearer " + token)) return json(401, { error: "Token requerido" });

  const invalid = () => json(400, { error: "Medición inválida, antigua o fuera de rango" });
  const text = await request.text();
  if (text.length === 0 || text.length > 4096) return invalid();
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return invalid();
  }
  const reading = parseReading(payload, Date.now());
  if (!reading) return invalid();

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: saved, error } = await supabaseAdmin.rpc("record_crowd_reading", {
    _event_id: crowdEventId,
    _count: reading.count,
    _observed_at: new Date(reading.observedAt * 1000).toISOString(),
  });
  if (error) {
    console.error("Crowd reading could not be saved");
    return json(503, { error: "No disponible" });
  }
  if (!saved) return invalid(); // a newer measurement is already stored
  return json(200, detectorSnapshot(reading, Date.now()));
}
