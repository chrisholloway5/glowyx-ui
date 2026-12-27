import { safeUrl, sourceHost } from "./safe-url.js";

/** With its letters written out, unless one of them can't be seen or turns the others round. */
function readable(path: string): string {
  try {
    const written = decodeURI(path);
    return /[\p{C}\p{Z}]/u.test(written) ? path : written;
  } catch {
    return path;
  }
}

/**
 * An address in the few letters that people read: `"harbour.example/tides"` for
 * `https://www.harbour.example/tides/?from=mail#march`. The name of the site is always the real one, and in
 * its `xn--` form where it has letters that can pass for others. What isn't safe to follow comes back as it is.
 */
export function shortAddress(href: string | null | undefined): string {
  const given = href?.trim() ?? "";
  const safe = safeUrl(given);
  if (!safe) return given;
  const path = safe.external ? new URL(safe.href).pathname : safe.href.replace(/^mailto:/i, "");
  return (
    sourceHost(safe.href) + readable(path.replace(/[?#].*$/, "").replace(/(?<!\/)\/+$/, "")) ||
    given
  );
}
