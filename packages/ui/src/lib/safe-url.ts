/*
 * An address from a model or a stranger is not only a place to go. `javascript:` runs in the page. And
 * a picture is fetched without anybody pressing it: words hidden on a page can make a model write one
 * whose address carries the conversation to somebody else's server. So pictures want `allow` too.
 */

export interface SafeUrlOptions {
  /**
   * What an address may begin with, without the colon. Default `["http", "https", "mailto"]`.
   * `javascript` and `vbscript` never pass, whatever stands here.
   */
  schemes?: readonly string[] | undefined;
  /** Whether an address inside your own site may pass, such as `/help` or `#prices`. Default `true`. */
  relative?: boolean | undefined;
  /**
   * The only places an address with a host may lead to: a list of origins, such as
   * `["https://images.example.com"]`, or a function that says so for each. For pictures and frames.
   * An address inside your own site isn't asked about, and a list lets no mail address through.
   * Default: every place.
   */
  allow?: readonly string[] | ((url: URL) => boolean) | undefined;
}

export interface SafeUrl {
  /** The address to use, as the browser will read it. Take this one, not the one you passed in. */
  href: string;
  /** Such as `"docs.example.com:8080"`, or `""` for an address without a host. */
  host: string;
  /** Whether it names a host. It may still be your own: compare `host` when that matters. */
  external: boolean;
  /**
   * Whether the name has letters beyond plain English ones, which can pass for others: "аpple.com"
   * with a Cyrillic a. `host` then has the form that gives it away, `xn--pple-43d.com`.
   */
  lookalike: boolean;
}

/** What a browser skips in front of an address and behind it. */
function trimmed(address: string): string {
  let [start, end] = [0, address.length];
  while (start < end && address.charAt(start) <= " ") start++;
  while (end > start && address.charAt(end - 1) <= " ") end--;
  return address.slice(start, end);
}

/** Whether it has a control character. Nothing honest has one within. */
const hasControl = (address: string) =>
  Array.from(address).some((sign) => sign < " " || sign === "\u007f");

/** The origin a list names, or none for what isn't one: with a path it would let in more than it says. */
function originOf(entry: string): string | undefined {
  try {
    const { origin, pathname, search, hash } = new URL(entry);
    return origin !== "null" && pathname === "/" && !search && !hash ? origin : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Reads an address that a model or a stranger wrote, and says what to link to. `null` for one that must
 * stay text: one that runs a script, one with a name before an `@` (`https://bank.example@evil.example`
 * leads to evil.example), one that can't be read. Works the same on a server.
 */
export function safeUrl(
  value: string | null | undefined,
  { schemes = ["http", "https", "mailto"], relative = true, allow }: SafeUrlOptions = {},
): SafeUrl | null {
  if (typeof value !== "string") return null;
  // Browsers drop tabs and line breaks wherever they are, so "java\nscript:" runs.
  let address = trimmed(value.replace(/[\t\n\r]/g, ""));
  if (!address || hasControl(address)) return null;

  const allowed = schemes.map((scheme) => scheme.toLowerCase().replace(/:$/, ""));
  // "//evil.example" and, to a browser, "/\evil.example" as well. Written out, so that what is
  // checked here is what the link leads to on any page.
  if (/^[\\/]{2}/.test(address)) {
    address = `${allowed.includes("https") || !allowed.includes("http") ? "https" : "http"}:${address}`;
  }

  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(address)?.[1]?.toLowerCase();
  if (!scheme) {
    return relative ? { href: address, host: "", external: false, lookalike: false } : null;
  }
  if (!allowed.includes(scheme) || scheme === "javascript" || scheme === "vbscript") return null;

  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  if (allow) {
    const passes =
      typeof allow === "function"
        ? allow(url)
        : allow.some((entry) => originOf(entry) === url.origin);
    if (!passes) return null;
  }
  return {
    href: url.href,
    host: url.host,
    external: url.host !== "",
    lookalike: /(?:^|\.)xn--/i.test(url.hostname),
  };
}

/**
 * The short name people know a site by: `"example.com"` for `https://www.example.com/a?b`. A port is
 * there only when it isn't the usual one. `""` for an address without a site, or one that isn't safe.
 */
export function sourceHost(href: string | null | undefined): string {
  const host = safeUrl(href, { schemes: ["http", "https"], relative: false })?.host ?? "";
  // "www.com" is a site of its own.
  return host.replace(/^www\.(?=[^.]+\.)/, "");
}
