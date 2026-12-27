/** Somewhere to read a path from. The name is reserved, so no site has it. */
const HERE = "https://return.invalid";

/** The longest path that is taken: a longer one breaks servers and headers. */
const LONGEST = 2000;

/** How often a path may have been encoded. Nothing honest comes near it. */
const LAYERS = 5;

/**
 * A page that ends or begins a session, at the start of a path or after a language, "api" or "account".
 * Not further down: /settings/login is a page to go back to.
 */
const sessionPage =
  /^(?:\/(?:[a-z]{2}(?:-[a-z]{2,4})?|api|auth|accounts?|users?))*\/(?:(?:sign|log)[-_]?(?:in|up|out|off)|register)(?:[/.]|$)/i;

function read(text: string): URL | undefined {
  try {
    const url = new URL(text, HERE);
    // "/.//evil.example" is read as the path "//evil.example", which leads away the next time.
    return url.origin === HERE && !url.pathname.startsWith("//") ? url : undefined;
  } catch {
    return undefined;
  }
}

/** Turns %2F into a slash, once. Letters beyond ASCII can't lead anywhere, so they stay. */
const decodeOnce = (path: string) =>
  path.replace(/%([0-7][0-9a-f])/gi, (_, code: string) =>
    String.fromCharCode(Number.parseInt(code, 16)),
  );

/** Whether the path stays on this site for a server or a proxy too that decodes it before it looks. */
function staysHere(path: string): boolean {
  let text = path;
  for (let layer = 0; layer <= LAYERS; layer++) {
    if (!read(text)) return false;
    const plain = decodeOnce(text);
    if (plain === text) return true;
    text = plain;
  }
  return false;
}

export interface SafeReturnPathOptions {
  /** Where to go without a good path. It is given back as it is. Default `"/"`. */
  fallback?: string | undefined;
  /**
   * A further rule of your own. It gets the address on a made-up site, so look at `pathname` and
   * `searchParams` only, and gives `false` for a path to refuse.
   */
  allow?: ((url: URL) => boolean) | undefined;
}

/**
 * Where to go after signing in: the path in `input`, such as the `next` of the address, if it is one
 * of this site, or else the fallback. It refuses other sites however they are written, the pages for
 * signing in, up and out, and anything over 2,000 characters. Whatever it gets, it never throws.
 *
 * Check on the server too, where the redirect is made: a link to your sign-in page can come from anyone.
 */
export function safeReturnPath(
  input: string | readonly string[] | null | undefined,
  { fallback = "/", allow }: SafeReturnPathOptions = {},
): string {
  if (typeof input !== "string" || !input.startsWith("/") || input.length > LONGEST)
    return fallback;
  const url = read(input);
  if (!url || !staysHere(url.pathname) || sessionPage.test(decodeOnce(url.pathname)))
    return fallback;
  if (allow && !allow(url)) return fallback;
  return url.pathname + url.search + url.hash;
}

/**
 * Adds the page somebody is on to a link that leads to signing in, as `next`: `/orders?page=2` makes
 * `/sign-in?next=%2Forders%3Fpage%3D2`. On the way from signing in to signing up, the `next` that is
 * there already goes along. Without a page worth going back to, such as `/`, the link stays as it is, and
 * so does one that leads to that page itself: whoever has arrived has nowhere left to go.
 */
export function withReturnPath(href: string, from: string | null | undefined): string {
  const next =
    safeReturnPath(from, { fallback: "" }) ||
    safeReturnPath(from && read(from)?.searchParams.get("next"), { fallback: "" });
  if (!next || next === "/" || next === href) return href;
  const [, path = "", query = "", hash = ""] =
    /^([^?#]*)(?:\?([^#]*))?(#[\s\S]*)?$/.exec(href) ?? [];
  const params = new URLSearchParams(query);
  params.set("next", next);
  return `${path}?${params}${hash}`;
}
