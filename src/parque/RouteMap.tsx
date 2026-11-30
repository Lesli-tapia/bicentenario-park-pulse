import type { ParkEvent } from "./events";
import { categoryIconUrl, mapUrl } from "./media";
import { journey } from "./route";

/** Park map with the dashed route, start and arrival markers and the "you are here" pin. */
export function RouteMap({
  large = false,
  event,
  origin,
}: {
  large?: boolean;
  event: ParkEvent;
  origin: string;
}) {
  const trip = journey(origin, event.id);
  const wide = !large;
  const at = (p: readonly [number, number]) => `translate(${p[0]} ${p[1]})`;
  return (
    <svg
      className={large ? "map large" : "map"}
      viewBox={wide ? "-549 0 2180 1453" : "0 0 1082 1453"}
      role="img"
      aria-label={`Ruta desde ${origin} hacia ${event.name}`}
    >
      <image
        href={mapUrl(event.id, large ? "vertical" : "horizontal")}
        x={wide ? -549 : 0}
        width={wide ? 2180 : 1082}
        height="1453"
      />
      <path
        id="route"
        d={trip.path}
        fill="none"
        stroke="var(--brand-blue)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray="14 13"
      />
      <g transform={at(trip.start)}>
        <circle r="17" fill="var(--brand-blue)" />
        <text
          x="-30"
          y="-25"
          textAnchor="end"
          fill="var(--brand-ink)"
          fontSize="34"
          fontFamily="Creato"
        >
          INICIO
        </text>
      </g>
      <g transform={at(trip.end)}>
        <image
          className="destination-marker"
          href={categoryIconUrl(event.category)}
          x="-42"
          y="-108"
          width="84"
          height="108"
          preserveAspectRatio="xMidYMax meet"
        />
        <text
          x="-28"
          y="-35"
          textAnchor="end"
          fill="var(--brand-ink)"
          fontSize="34"
          fontFamily="Creato"
        >
          LLEGADA
        </text>
      </g>
      {/* The visit engine moves this marker along #route while walking. */}
      <g id="walker" transform={at(trip.start)}>
        <circle className="beacon" r="26" fill="var(--brand-orange)" opacity=".6" />
        <svg x="-31" y="-86" width="66" height="103" viewBox="350 180 150 235">
          <circle fill="#405ca3" cx="420.94" cy="376.47" r="29.92" />
          <path
            fill="#febe2f"
            stroke="#405ca3"
            strokeMiterlimit="10"
            strokeWidth="9.48"
            d="M482.27,254.94c0,43.97-61.33,110.54-61.33,110.54,0,0-61.32-64.15-61.32-110.54,0-33.87,27.46-61.32,61.32-61.32S482.27,221.07,482.27,254.94Z"
          />
          <circle fill="#415ca4" cx="420.94" cy="253.66" r="34.97" />
        </svg>
      </g>
    </svg>
  );
}
