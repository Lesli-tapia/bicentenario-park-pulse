const paths = {
  walk: "M12 4a2 2 0 1 0 0 .1 M10 8l4 2 3 4 M10 8l-3 6H3 M11 12l-2 6-4 4 M12 14l4 4v5",
  bus: "M5 17V4h14v13H5 M5 10h14 M9 4v6 M15 4v6 M7 17v4 M17 17v4 M8 14h1 M15 14h1",
  pin: "M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13 M15 9a3 3 0 1 0-6 0 3 3 0 0 0 6 0",
  clock: "M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0 M12 5v7l5 3",
  person: "M15 5a3 3 0 1 0-6 0 3 3 0 0 0 6 0 M5 22v-7a7 7 0 0 1 14 0v7",
  voice: "M4 9h4l6-5v16l-6-5H4V9 M18 8q5 4 0 8",
} as const;

export function Icon({ kind }: { kind: keyof typeof paths }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={paths[kind]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
