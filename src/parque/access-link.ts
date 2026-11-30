import { events } from "./events";

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1", "[::1]"];

/** Public address used for the access QR codes when /acceso is opened from a preview or locally. */
export const PUBLISHED_ADDRESS = "https://bicentenario-park-pulse.lovable.app";

/** The destinations that carry a printed access QR code: the three exhibition projects. */
export const ACCESS_EVENT_IDS: readonly string[] = ["proyecto-1", "proyecto-2", "proyecto-3"];
export const accessEvents = events.filter((e) => ACCESS_EVENT_IDS.includes(e.id));

const isEventId = (id: string | null): id is string => events.some((e) => e.id === id);

/** Builds the visitor link that opens one event's description; local-only addresses are rejected. */
export function accessLink(address: string, eventId: string = events[0].id): string | null {
  try {
    const url = new URL(address);
    if (!["http:", "https:"].includes(url.protocol) || LOCAL_HOSTS.includes(url.hostname))
      return null;
    if (!isEventId(eventId)) return null;
    url.search = "";
    url.searchParams.set("evento", eventId);
    url.hash = "evento";
    return url.href;
  } catch {
    return null;
  }
}

/** The event an access link asks for: a known `evento` id together with the #evento screen. */
export function linkedEvent(search: string, hash: string): string | null {
  const page = hash.replace(/^#/, "");
  if (page !== "" && page !== "evento") return null;
  const id = new URLSearchParams(search).get("evento");
  return isEventId(id) ? id : null;
}

/** Editor previews are not reachable by visitors, so they never go into a QR code. */
export function isPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  const first = host.split(".")[0] ?? "";
  if (/\.(lovableproject|lovableproject-dev)\.com$/.test(host)) return true;
  if (!/\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host)) return false;
  return (
    /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first) ||
    /^live--/.test(first) ||
    /^project--.+-dev$/.test(first)
  );
}

/** The address visitors can reach: where the page is open, unless that is local or a preview. */
export function publicAddress(origin: string): string {
  try {
    const { hostname } = new URL(origin);
    if (LOCAL_HOSTS.includes(hostname) || isPreviewHost(hostname)) return PUBLISHED_ADDRESS;
    return origin;
  } catch {
    return PUBLISHED_ADDRESS;
  }
}
