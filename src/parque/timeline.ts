import type { TimelineConfig } from "./config";

export type Phase = "waiting" | "verified" | "walking" | "arrived" | "rating";

export function routeDuration(durations: number[], gap: number): number {
  return durations.reduce((sum, d) => sum + d, 0) + gap * Math.max(0, durations.length - 1);
}

export function segmentAt(elapsed: number, durations: number[], gap: number) {
  let start = 0;
  for (let index = 0; index < durations.length; index++) {
    const duration = durations[index] ?? 0;
    if (elapsed < start + duration)
      return { index, offset: Math.max(0, elapsed - start), gap: false };
    start += duration;
    if (index < durations.length - 1 && elapsed < start + gap)
      return { index, offset: duration, gap: true };
    start += gap;
  }
  return null;
}

export function phaseAt(
  kind: "walk" | "ride" | undefined,
  elapsed: number,
  duration: number,
  config: TimelineConfig,
): Phase {
  if (kind === "ride") {
    if (elapsed < config.wait) return "waiting";
    if (elapsed < config.wait + config.verified) return "verified";
    if (elapsed < config.wait + config.verified + config.arrival) return "arrived";
    return "rating";
  }
  if (elapsed < duration + config.afterRoute) return "walking";
  if (elapsed < duration + config.afterRoute + config.arrival) return "arrived";
  return "rating";
}
