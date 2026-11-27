import type { ReactNode } from "react";
import { logoUrl } from "./media";

/** Phone-width frame with the park header, shared by every screen. */
export function ParqueShell({ children, after }: { children: ReactNode; after?: ReactNode }) {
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
        <header>
          <img src={logoUrl} alt="Parque Bicentenario" width={182} height={59} />
        </header>
        {children}
      </div>
      {after}
    </div>
  );
}
