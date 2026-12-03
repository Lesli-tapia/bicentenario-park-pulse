import type { ReactNode } from "react";
import { logoUrl } from "./media";

/** Phone-width frame with the park header, shared by every screen. */
export function ParqueShell({
  children,
  after,
  onBack,
}: {
  children: ReactNode;
  after?: ReactNode;
  onBack?: (() => void) | undefined;
}) {
  return (
    <div className="pb">
      <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
        <defs>
          <filter id="white-logo" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 3 0 0 0 -1.6" />
          </filter>
        </defs>
      </svg>
      <div className="phone">
        <header className={onBack ? "navigation-header" : undefined}>
          <img src={logoUrl} alt="Parque Bicentenario" width={182} height={59} />
          {onBack && (
            <button
              className="navigation-back"
              type="button"
              aria-label="Volver al evento"
              onClick={onBack}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 12H5m7-7-7 7 7 7" />
              </svg>
            </button>
          )}
        </header>
        {children}
      </div>
      {after}
    </div>
  );
}
