import { events, type ParkEvent } from "./events";
import {
  mainTags,
  summarize,
  validateReview,
  type ReviewRow,
  type SharedSummary,
} from "./review-model";

const OPINIONS_KEY = "bicentenario-opinions-v1";
const SHARED_KEY = "bicentenario-shared-v1";
const LEGACY_KEY = "bicentenario-reviews";
const SESSION_KEY = "bicentenario-anonymous-session";
const API = "/api/recommendations";

type StoredReview = ReviewRow & { synced?: boolean };

export interface EventResults {
  /** Average of visitors' stars, or the event's starting score while nobody has rated it. */
  rating: number | null;
  ratingCount: number;
  mainTags: string[];
  /** True when the totals include every visitor's opinions, not only this device's. */
  shared: boolean;
  /** True while only the made-up starting score is showing. */
  demo: boolean;
}

function read<T>(key: string): Record<string, T> {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as Record<string, T> | null) ?? {};
  } catch {
    return {};
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode); opinions then last for this visit only.
  }
}

/** Random identifier for this device; it says nothing about the person. */
export function anonymousSession(): string {
  let id: string | null = null;
  try {
    id = localStorage.getItem(SESSION_KEY);
  } catch {
    // ignored
  }
  if (!id) {
    id =
      globalThis.crypto?.randomUUID?.() ??
      "anon-" + Date.now().toString(36) + Math.random().toString(36).slice(2);
    try {
      localStorage.setItem(SESSION_KEY, id);
    } catch {
      // ignored
    }
  }
  return id;
}

/**
 * Visitors' opinions: kept on the device, sent to the shared store when there is a
 * connection, and combined with everyone else's totals for the event screen.
 */
export class ReviewStore {
  private memory = read<StoredReview>(OPINIONS_KEY);
  private shared = read<SharedSummary>(SHARED_KEY);
  private syncing: Promise<void> | null = null;

  /** Records one opinion per visit and event, then tries to share it. */
  store(row: unknown): Promise<void> {
    const candidate = row as { event?: unknown } | null;
    const clean = validateReview(
      row,
      events.find((e) => e.id === candidate?.event),
    );
    this.memory = { ...read<StoredReview>(OPINIONS_KEY), ...this.memory };
    const repeated = Object.values(this.memory).some(
      (r) => r.event === clean.event && r.visit === clean.visit,
    );
    if (!repeated) {
      this.memory[clean.id] = clean;
      write(OPINIONS_KEY, this.memory);
    }
    return this.sync();
  }

  private localRows() {
    const current = Object.values({ ...read<StoredReview>(OPINIONS_KEY), ...this.memory });
    // Opinions left with the earlier version of the app still count on this device.
    const old = Object.values(read<Partial<ReviewRow>>(LEGACY_KEY))
      .map((r) => ({ ...r, event: r.event || "festival-flores" }))
      .filter((r) => !current.some((n) => n.visit === r.visit && n.event === r.event));
    return [...current, ...old];
  }

  results(event: ParkEvent): EventResults {
    const cache = this.shared[event.id];
    let ratingCount: number;
    let average: number | null;
    let tags: string[];
    if (cache) {
      const known = new Set(cache.ids);
      const pending = this.localRows().filter(
        (r) => !(r.id && known.has(r.id)) && !(r.visit && cache.visits.includes(r.visit)),
      );
      const extra = summarize(event, pending);
      const frequencies = { ...cache.frequencies };
      for (const [tag, n] of Object.entries(extra.frequencies))
        frequencies[tag] = (frequencies[tag] ?? 0) + n;
      ratingCount = cache.ratingCount + extra.ratingCount;
      const ratingSum = cache.ratingSum + extra.ratingSum;
      average = ratingCount ? ratingSum / ratingCount : null;
      tags = mainTags(event, frequencies);
    } else {
      const local = summarize(event, this.localRows());
      ({ ratingCount, average } = local);
      tags = local.mainTags;
    }
    return {
      rating: average ?? event.initialRating,
      ratingCount,
      mainTags: tags,
      shared: Boolean(cache),
      demo: ratingCount === 0 && event.initialRating !== null,
    };
  }

  /** Fetches everyone's totals for one event. */
  async refresh(id: string): Promise<boolean> {
    try {
      const response = await fetch(API + "?event=" + encodeURIComponent(id), {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw new Error("unavailable");
      const data = (await response.json()) as SharedSummary;
      if (data.event !== id || !Array.isArray(data.ids) || !Array.isArray(data.visits))
        throw new Error("unexpected");
      this.shared[id] = data;
      write(SHARED_KEY, this.shared);
      return true;
    } catch {
      return false;
    }
  }

  /** Sends the opinions that have not reached the shared store yet. */
  sync(): Promise<void> {
    this.syncing ??= (async () => {
      this.memory = { ...read<StoredReview>(OPINIONS_KEY), ...this.memory };
      for (const row of Object.values(this.memory)) {
        if (row.synced) continue;
        try {
          const { synced: _synced, ...body } = row;
          const response = await fetch(API, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(4000),
          });
          if (!response.ok) continue;
          row.synced = true;
          write(OPINIONS_KEY, this.memory);
          await this.refresh(row.event);
        } catch {
          break; // offline: try again later
        }
      }
    })().finally(() => {
      this.syncing = null;
    });
    return this.syncing;
  }
}
