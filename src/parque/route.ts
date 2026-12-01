import { routeGeometry, routeNodes, type Point } from "./events";

// Pixel coordinates on the vertical park map. The preview and the route share this geometry.
export const route = {
  width: 1082,
  height: 1453,
  start: [431, 1290] as Point,
  end: [902, 330] as Point,
  stops: [0, 0.23, 0.46, 0.73, 1],
};

export function routeProgress(elapsed: number, durations: number[], gap: number): number {
  let start = 0;
  for (let i = 0; i < durations.length; i++) {
    const span = (durations[i] ?? 0) + (i < durations.length - 1 ? gap : 0);
    if (elapsed < start + span) {
      const from = route.stops[i] ?? 1;
      const to = route.stops[Math.min(i + 1, route.stops.length - 1)] ?? 1;
      return from + (to - from) * Math.max(0, Math.min(1, (elapsed - start) / span));
    }
    start += span;
  }
  return 1;
}

// All destinations lie on the two original white paths. Shared junction: [470,715].
const cubic = (a: Point, b: Point, c: Point, d: Point, t: number): Point => {
  const at = (i: 0 | 1) =>
    (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t * t * c[i] + t ** 3 * d[i];
  return [at(0), at(1)];
};
const trunk = Array.from({ length: 41 }, (_, i) =>
  cubic(routeGeometry.start, ...routeGeometry.trunkControls, routeGeometry.junction, i / 40),
);
const branch = Array.from({ length: 41 }, (_, i) =>
  cubic(routeGeometry.junction, ...routeGeometry.branchControls, routeGeometry.end, i / 40),
);
const network = [...trunk, ...branch.slice(1)];

export function journey(origin = "information", id = "festival-flores") {
  const from = routeNodes[origin] ?? 0;
  const to = routeNodes[id] ?? 80;
  const points = network.slice(Math.min(from, to), Math.max(from, to) + 1);
  if (from > to) points.reverse();
  const start = points[0] ?? routeGeometry.start;
  const end = points.at(-1) ?? start;
  return {
    start,
    end,
    path: curvedPath(from, to),
  };
}

// Exact cubic subcurves keep the marker on bends, including journeys in reverse.
type Curve = readonly [Point, Point, Point, Point];
const lerp = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
function split(c: Curve, t: number): [Curve, Curve] {
  const a = lerp(c[0], c[1], t),
    b = lerp(c[1], c[2], t),
    d = lerp(c[2], c[3], t);
  const e = lerp(a, b, t),
    f = lerp(b, d, t),
    g = lerp(e, f, t);
  return [
    [c[0], a, e, g],
    [g, f, d, c[3]],
  ];
}
function curvedPath(from: number, to: number): string {
  const curves: Curve[] = [
    [routeGeometry.start, ...routeGeometry.trunkControls, routeGeometry.junction],
    [routeGeometry.junction, ...routeGeometry.branchControls, routeGeometry.end],
  ];
  const pieces: Curve[] = [];
  const low = Math.min(from, to),
    high = Math.max(from, to);
  curves.forEach((curve, i) => {
    const a = Math.max(0, (low - i * 40) / 40),
      b = Math.min(1, (high - i * 40) / 40);
    if (b <= a) return;
    const head = split(curve, b)[0];
    pieces.push(a === 0 ? head : split(head, a / b)[1]);
  });
  if (from > to) {
    pieces.reverse();
    pieces.forEach((c, i) => {
      pieces[i] = [c[3], c[2], c[1], c[0]];
    });
  }
  if (!pieces.length) return "M" + (network[from] ?? routeGeometry.start).join(" ");
  return (
    "M" +
    pieces[0]![0].join(" ") +
    pieces
      .map(
        (c) =>
          " C" +
          c
            .slice(1)
            .map((p) => p.join(" "))
            .join(" "),
      )
      .join("")
  );
}
