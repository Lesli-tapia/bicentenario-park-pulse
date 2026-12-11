import { useId } from "react";
import type { ParkEvent } from "./events";
import { categoryIconUrl, mapUrl } from "./media-runtime";
import { userMarkerUrl } from "./media-runtime";
import { journey } from "./route";
import { illustratedRoutes } from "./illustrated-routes";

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
  const drawing = illustratedRoutes[event.id]?.[large ? "vertical" : "horizontal"];
  const trip = drawing ?? journey(origin, event.id);
  const maskId = useId();
  const wide = !large;
  const at = (p: readonly [number, number]) => `translate(${p[0]} ${p[1]})`;
  return (
    <svg
      className={large ? "map large" : "map"}
      viewBox={
        drawing
          ? `0 0 ${drawing.width} ${drawing.height}`
          : wide
            ? "-549 0 2180 1453"
            : "0 0 1082 1453"
      }
      role="img"
      aria-label={`Ruta desde ${event.walkOnly ? "A nuestro ritmo" : origin} hacia ${event.name}`}
    >
      <image
        href={mapUrl(event.id, large ? "vertical" : "horizontal")}
        x={drawing ? 0 : wide ? -549 : 0}
        width={drawing?.width ?? (wide ? 2180 : 1082)}
        height={drawing?.height ?? 1453}
      />
      <defs>
        <mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x={drawing ? 0 : -549}
          y="0"
          width={drawing?.width ?? 2180}
          height={drawing?.height ?? 1453}
        >
          <path
            className="route-remaining"
            d={trip.path}
            pathLength="1"
            fill="none"
            stroke="white"
            strokeWidth="11"
            strokeDasharray="1 1"
          />
        </mask>
      </defs>
      <path
        id="route"
        d={trip.path}
        fill="none"
        stroke="#febe2f"
        mask={`url(#${maskId})`}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray="14 13"
      />
      <g transform={at(trip.start)}>
        <circle r="17" fill="var(--brand-blue)" />
        <text
          x={trip.start[0] < 150 ? 30 : -30}
          y="-25"
          textAnchor={trip.start[0] < 150 ? "start" : "end"}
          fill="var(--brand-ink)"
          fontSize="34"
          fontFamily="Creato"
        >
          INICIO
        </text>
      </g>
      <g transform={at(trip.end)}>
        <svg
          className="destination-marker"
          x="-42"
          y="-106"
          width="84"
          height="106"
          viewBox="290 130 262 330"
          preserveAspectRatio="xMidYMax meet"
        >
          <image href={categoryIconUrl(event.category)} width="841.89" height="595.28" />
        </svg>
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
        <svg x="-31.52" y="-86.47" width="66" height="103" viewBox="350 180 150 235">
          <image href={userMarkerUrl} width="841.89" height="595.28" />
        </svg>
      </g>
    </svg>
  );
}
