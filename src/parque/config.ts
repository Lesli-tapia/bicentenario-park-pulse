import { events, routeInstructions } from "./events";

// Timings in milliseconds. `wait` must stay at or below 8000 for the exhibition flow.
export const config = {
  api: "/api/crowd",
  wait: 8000,
  verified: 6000,
  arrival: 8000,
  afterRoute: 3000,
  audioGap: 600,
  routeGap: 2200,
  routeFallback: 5000,
  walk: 20000,
  ride: 6000,
  visit: 8000,
  exit: 0,
} as const;

export type TimelineConfig = Pick<typeof config, "wait" | "verified" | "arrival" | "afterRoute">;

export const mainEvent = events[0];
export const recommendations = events.slice(1);
export const instructions = routeInstructions("information", mainEvent);
