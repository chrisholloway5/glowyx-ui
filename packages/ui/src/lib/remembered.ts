/** What makes a stored answer count. */
export interface RememberedRules<T = unknown> {
  /** Another version than the stored one makes what is stored count as absent. */
  version?: string | number | undefined;
  /** How many days an answer counts after it was stored. Without it, for good. */
  days?: number | undefined;
  /** Checks what was stored, and gives it its type. `undefined` makes it count as absent. */
  parse?: ((raw: unknown) => T | undefined) | undefined;
}

/** A key for `rememberedScript`, with the options that `useRemembered` gets for it. */
export interface RememberedKey extends Pick<RememberedRules, "version" | "days"> {
  key: string;
  store?: "local" | "session" | "cookie" | undefined;
}

const DAY = 86_400_000;

/** Clocks differ. An answer from further ahead than this was stored before the clock was set back. */
const AHEAD = DAY;

const versionOf = (version: unknown) => (version === undefined ? "" : String(version));

/** The text that is stored for a value. */
export function encodeRemembered(value: unknown, version: string | number | undefined): string {
  return JSON.stringify({ value, version, at: Date.now() });
}

/** The value in a stored text, or `undefined` when it doesn't count. */
export function decodeRemembered<T>(
  text: string | null | undefined,
  { version, days, parse }: RememberedRules<T>,
): T | undefined {
  if (!text) return undefined;
  try {
    const entry = JSON.parse(text);
    if (typeof entry?.at !== "number" || versionOf(entry.version) !== versionOf(version)) {
      return undefined;
    }
    const age = Date.now() - entry.at;
    if (days !== undefined && !(age <= days * DAY && age >= -AHEAD)) return undefined;
    return parse ? parse(entry.value) : entry.value;
  } catch {
    // Not ours, or cut short.
    return undefined;
  }
}

/** The text of one cookie in a `Cookie` header, or in `document.cookie`. */
export function cookieText(cookies: string | null | undefined, key: string): string | null {
  const name = `${encodeURIComponent(key)}=`;
  const found = cookies?.split(/; */).find((cookie) => cookie.startsWith(name));
  if (found === undefined) return null;
  try {
    return decodeURIComponent(found.slice(name.length));
  } catch {
    return null;
  }
}

/** The attribute of `<html>` that says what is remembered under a key. */
export const rememberedAttribute = (key: string) =>
  `data-remembered-${key.toLowerCase().replace(/[^a-z0-9-]/g, "-")}`;

/** What stands in it: a plain value as text, and nothing for an object or a list. */
export const attributeText = (value: unknown) =>
  value !== null && typeof value === "object" ? "" : String(value);

/**
 * Reads on a server what `useRemembered` stored in a cookie: `cookieHeader` is the request's `Cookie`
 * header. Give it the same `version`, `days` and `parse`. `undefined` when nothing counts.
 */
export function readRemembered<T = unknown>(
  cookieHeader: string | null | undefined,
  key: string,
  rules: RememberedRules<T> = {},
): T | undefined {
  return decodeRemembered(cookieText(cookieHeader, key), rules);
}

/**
 * The text of an inline script for the `<head>` of a static page. Before the first paint it puts
 * `data-remembered-<key>` on `<html>` for each key with an answer that counts, so that CSS can use it.
 */
export function rememberedScript(keys: readonly (string | RememberedKey)[]): string {
  const jobs = keys.map((each) => {
    const { key, version, days, store = "local" } = typeof each === "string" ? { key: each } : each;
    const name = store === "cookie" ? `${encodeURIComponent(key)}=` : key;
    return [store, name, rememberedAttribute(key), versionOf(version), days ?? null];
  });
  // The same rules as decodeRemembered. In a script element, "<" could end the script.
  const data = JSON.stringify(jobs).replace(/</g, "\\u003c");
  return `(function(d){${data}.forEach(function(j){try{var t,e,a,v;if(j[0]=="cookie"){t=d.cookie.split(/; */).filter(function(c){return c.indexOf(j[1])==0})[0];t=t&&decodeURIComponent(t.slice(j[1].length))}else t=window[j[0]+"Storage"].getItem(j[1]);e=JSON.parse(t);a=Date.now()-e.at;v=e.value;if(typeof e.at!="number"||v===undefined||(e.version===undefined?"":String(e.version))!==j[3]||j[4]!==null&&!(a<=j[4]*${DAY}&&a>=-${AHEAD}))return;d.documentElement.setAttribute(j[2],v!==null&&typeof v=="object"?"":String(v))}catch(_){}})})(document)`;
}
