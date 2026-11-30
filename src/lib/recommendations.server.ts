import { events } from "@/parque/events";
import {
  summarize,
  validateReview,
  type ReviewRow,
  type SharedSummary,
} from "@/parque/review-model";

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const COLUMNS = "id, event, session, visit, rating, recommend, tags, at";
const PAGE = 1000;
const MAX_ROWS = 20000;

const sameOpinion = (a: ReviewRow, b: ReviewRow) =>
  a.id === b.id &&
  a.event === b.event &&
  a.session === b.session &&
  a.visit === b.visit &&
  a.rating === b.rating &&
  a.recommend === b.recommend &&
  JSON.stringify(a.tags) === JSON.stringify(b.tags) &&
  Date.parse(a.at) === Date.parse(b.at);

/** Everyone's totals for one event. Device identifiers are never returned. */
export async function readRecommendations(eventId: string | null): Promise<Response> {
  const event = events.find((e) => e.id === eventId);
  if (!event) return json(400, { error: "Destino inválido" });
  // The table is not reachable from the browser; only this server code reads it.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const rows: Pick<ReviewRow, "id" | "event" | "visit" | "rating" | "recommend" | "tags">[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error } = await supabaseAdmin
      .from("recommendations")
      .select("id, event, visit, rating, recommend, tags")
      .eq("event", event.id)
      .order("created_at")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) {
      console.error("Opinions could not be read");
      return json(503, { error: "Almacenamiento compartido no disponible" });
    }
    rows.push(...data);
    if (data.length < PAGE) break;
  }
  const summary: SharedSummary = {
    ...summarize(event, rows),
    ids: rows.map((r) => r.id),
    visits: rows.map((r) => r.visit),
  };
  return json(200, summary);
}

/** Saves one anonymous opinion; a visit can only be confirmed once per event. */
export async function saveRecommendation(request: Request): Promise<Response> {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return json(415, { error: "Se requiere JSON" });
  const invalid = () => json(400, { error: "Opinión inválida o visita ya confirmada" });
  const text = await request.text();
  if (new TextEncoder().encode(text).length > 8192)
    return json(413, { error: "Solicitud demasiado grande" });
  let row: ReviewRow;
  try {
    const payload = JSON.parse(text) as { event?: unknown } | null;
    row = validateReview(
      payload,
      events.find((e) => e.id === payload?.event),
    );
  } catch {
    return invalid();
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const existing = async () => {
    const byId = await supabaseAdmin
      .from("recommendations")
      .select(COLUMNS)
      .eq("id", row.id)
      .maybeSingle();
    if (byId.error || byId.data) return byId;
    return supabaseAdmin
      .from("recommendations")
      .select(COLUMNS)
      .eq("event", row.event)
      .eq("visit", row.visit)
      .maybeSingle();
  };
  // A repeated send of the same opinion succeeds; a different one for the same visit does not.
  const answer = (stored: ReviewRow) => (sameOpinion(stored, row) ? json(200, { id: row.id }) : invalid());

  const before = await existing();
  if (before.error) return json(503, { error: "Almacenamiento compartido no disponible" });
  if (before.data) return answer(before.data);

  const { error } = await supabaseAdmin.from("recommendations").insert(row);
  if (!error) return json(200, { id: row.id });
  if (error.code === "23505") {
    const after = await existing();
    if (after.data) return answer(after.data);
  }
  console.error("Opinion could not be saved");
  return json(503, { error: "Almacenamiento compartido no disponible" });
}
