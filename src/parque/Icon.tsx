import { iconUrl, type IconKind } from "./media";

/** The exhibition's own icons; only the voice symbol is drawn here. */
export function Icon({ kind }: { kind: IconKind | "voice" }) {
  if (kind !== "voice")
    return <img className="icon" src={iconUrl(kind)} alt="" aria-hidden="true" />;
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 9h4l6-5v16l-6-5H4V9 M18 8q5 4 0 8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
