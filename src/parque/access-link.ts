const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1", "[::1]"];

/** Builds the visitor link for an app address; local-only addresses are rejected. */
export function accessLink(address: string): string | null {
  try {
    const url = new URL(address);
    if (!["http:", "https:"].includes(url.protocol) || LOCAL_HOSTS.includes(url.hostname))
      return null;
    url.searchParams.set("evento", "festival-flores");
    url.hash = "evento";
    return url.href;
  } catch {
    return null;
  }
}
