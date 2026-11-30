// Rules for opinions, shared by the visitor's browser and the server.

export interface ReviewRow {
  id: string;
  event: string;
  session: string;
  visit: string;
  rating: number | null;
  recommend: boolean;
  tags: string[];
  at: string;
}

/** What the rules need to know about an event. */
export interface ReviewEvent {
  id: string;
  tags: string[];
  recommendationOptions: string[];
}

export interface ReviewSummary {
  event: string;
  ratingCount: number;
  ratingSum: number;
  average: number | null;
  frequencies: Record<string, number>;
  mainTags: string[];
}

/** The two labels shown on the event: the most voted reasons, then the event's own. */
export function mainTags(event: ReviewEvent, frequencies: Record<string, number> = {}): string[] {
  const order = [...new Set([...event.recommendationOptions, ...event.tags])];
  const votes = (tag: string) => frequencies[tag] ?? 0;
  const voted = order
    .filter((tag) => votes(tag) > 0)
    .sort((a, b) => votes(b) - votes(a) || order.indexOf(a) - order.indexOf(b));
  return [...new Set([...voted, ...event.tags])].slice(0, 2);
}

const IDENTIFIER = /^[a-zA-Z0-9_-]{1,100}$/;

/** Returns the clean opinion, or throws when any part of it is not allowed. */
export function validateReview(input: unknown, event: ReviewEvent | undefined): ReviewRow {
  const row = (input ?? {}) as Record<string, unknown>;
  if (!input || typeof input !== "object" || !event || row["event"] !== event.id)
    throw new Error("Destino inválido");
  const { id, session, visit, rating, recommend, tags, at } = row;
  for (const value of [id, session, visit])
    if (typeof value !== "string" || !IDENTIFIER.test(value))
      throw new Error("Identificador inválido");
  if (rating !== null && (!Number.isInteger(rating) || Number(rating) < 1 || Number(rating) > 5))
    throw new Error("Valoración inválida");
  // Reasons are only for visitors who recommend, and only from this event's list.
  if (
    typeof recommend !== "boolean" ||
    !Array.isArray(tags) ||
    tags.length > event.recommendationOptions.length ||
    tags.some((tag) => !event.recommendationOptions.includes(tag as string)) ||
    (!recommend && tags.length > 0)
  )
    throw new Error("Etiquetas inválidas");
  if (typeof at !== "string" || at.length > 40 || !Number.isFinite(Date.parse(at)))
    throw new Error("Fecha inválida");
  return {
    id: id as string,
    event: event.id,
    session: session as string,
    visit: visit as string,
    rating: rating as number | null,
    recommend,
    tags: [...new Set(tags as string[])],
    at,
  };
}

type Countable = Pick<ReviewRow, "event"> & Partial<Pick<ReviewRow, "rating" | "recommend" | "tags">>;

export function summarize(event: ReviewEvent, rows: Countable[]): ReviewSummary {
  const frequencies: Record<string, number> = Object.fromEntries(
    event.recommendationOptions.map((tag) => [tag, 0]),
  );
  let sum = 0;
  let count = 0;
  for (const row of rows) {
    if (row.event !== event.id) continue;
    const rating = row.rating;
    if (typeof rating === "number" && Number.isInteger(rating) && rating >= 1 && rating <= 5) {
      sum += rating;
      count++;
    }
    if (row.recommend)
      for (const tag of new Set(row.tags ?? []))
        if (tag in frequencies) frequencies[tag] = (frequencies[tag] ?? 0) + 1;
  }
  return {
    event: event.id,
    ratingCount: count,
    ratingSum: sum,
    average: count ? sum / count : null,
    frequencies,
    mainTags: mainTags(event, frequencies),
  };
}

/** What the server shares for one event: totals plus which opinions they already include. */
export interface SharedSummary extends ReviewSummary {
  ids: string[];
  visits: string[];
}
