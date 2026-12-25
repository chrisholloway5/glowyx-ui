/**
 * Filters, sorting and page of a product list as an address, and back. Pure functions, so a server can
 * read the address for its first HTML and write each filter as a real link. In a browser alone,
 * useAddressState does the same as a hook.
 *
 * @example
 * // What the list knows. A new list of the same shop has another one.
 * export const coats = {
 *   brand: "many",
 *   size: "many",
 *   price: "range",
 *   sort: ["suggested", "newest", "price-up", "price-down"],
 *   q: "text",
 *   page: "number",
 * } as const satisfies ShopQuerySchema;
 *
 * @example
 * // Next.js. A page on the server passes its `await searchParams` to readShopQuery in the same way.
 * const address = useSearchParams();
 * const query = readShopQuery(coats, address);
 * const change = (part: ShopQueryChange<typeof coats>) =>
 *   router.push(shopQueryHref(coats, query, part, address));
 *
 * @example
 * // React Router
 * const [address] = useSearchParams();
 * const query = readShopQuery(coats, address);
 * navigate(shopQueryHref(coats, query, { brand: ["Fernhill"] }, address));
 *
 * @example
 * // No router. Listen to "popstate" too, and read the address again.
 * history.pushState(null, "", shopQueryHref(coats, query, { page: 2 }, location.href));
 *
 * Push what is decided by a press, so that Back takes back one decision. For what is dragged or typed
 * replace the entry (`router.replace`, `history.replaceState`), or Back goes through every step of it.
 */

/**
 * What a group of the address holds:
 *
 * - `"many"`: any number of values, `brand=a&brand=b`, as a form with checkboxes sends them.
 * - `"range"`: from and to, `price=20-80`. One end may be open: `price=20-`.
 * - `"text"`: what was searched for.
 * - `"number"`: the page, from 1 on. Goes back to 1 when anything else changes.
 * - a list: one of these values. The first is the default.
 */
export type ShopQueryGroup = "many" | "range" | "text" | "number" | readonly [string, ...string[]];

/** The groups by their name in the address. Their order here is their order there. */
export type ShopQuerySchema = Readonly<Record<string, ShopQueryGroup>>;

/** From and to, as Range Filter has them. `null` is an open end. */
export type ShopQueryRange = readonly [from: number | null, to: number | null];

type ValueOf<Group> = Group extends "many"
  ? readonly string[]
  : Group extends "range"
    ? ShopQueryRange
    : Group extends "number"
      ? number
      : Group extends readonly (infer Choice)[]
        ? Choice
        : string;

/** What the address says, with a value for every group. */
export type ShopQuery<Schema extends ShopQuerySchema> = {
  [Name in keyof Schema]: ValueOf<Schema[Name]>;
};

/** Some groups of a query. One that is `undefined` has its default. */
export type ShopQueryChange<Schema extends ShopQuerySchema> = {
  [Name in keyof Schema]?: ValueOf<Schema[Name]> | undefined;
};

/**
 * An address: the text behind the "?", a whole one ("/coats?brand=a"), URLSearchParams, or the object
 * that Next.js gives a page.
 */
export type ShopAddress =
  string | URLSearchParams | Readonly<Record<string, string | readonly string[] | undefined>>;

/** Prices of some currencies have three digits. More only come from a sum gone wrong. */
const DIGITS = 3;

/** The path and the parameters of an address. The path is "" when it has none. */
function takeApart(address: ShopAddress): [path: string, params: URLSearchParams] {
  if (address instanceof URLSearchParams) return ["", address];
  if (typeof address !== "string") {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(address)) {
      for (const one of typeof value === "string" ? [value] : (value ?? [])) {
        params.append(name, one);
      }
    }
    return ["", params];
  }
  // Without its host: a server behind a proxy sees another one than people do.
  const [, host, rest = ""] = /^(https?:\/\/[^/?#]*)?([^#]*)/i.exec(address) ?? [];
  if (!host && !rest.startsWith("/")) return ["", new URLSearchParams(rest)];
  const [, path = "", search = ""] = /^([^?]*)([\s\S]*)/.exec(rest) ?? [];
  // "//elsewhere.example" would be a link to another host, and anybody can send a server that path.
  // Browsers leave out a tab or a new line between the two.
  return [`/${path.replace(/^[/\\\s]+/, "")}`, new URLSearchParams(search)];
}

const unique = (values: readonly string[]) => [...new Set(values)].filter((one) => one.trim());

/** A price as text, or "" for none. */
function limitText(limit: number | null | undefined): string {
  if (typeof limit !== "number" || !(limit >= 0 && limit <= Number.MAX_SAFE_INTEGER)) return "";
  return String(Number(limit.toFixed(DIGITS)));
}

function readRange(text: string | undefined): ShopQueryRange {
  const [, from, to] = /^(\d+(?:\.\d+)?)?-(\d+(?:\.\d+)?)?$/.exec(text ?? "") ?? [];
  const [low, high] = [from, to].map((one) => {
    const kept = one && limitText(Number(one));
    return kept ? Number(kept) : null;
  }) as [number | null, number | null];
  return low !== null && high !== null && low > high ? [high, low] : [low, high];
}

const pageOf = (text: unknown) => {
  const page = /^\d+$/.test(String(text)) ? Number(text) : 1;
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
};

function read(group: ShopQueryGroup, texts: readonly string[]): unknown {
  const [text] = texts;
  if (group === "many") return unique(texts);
  if (group === "range") return readRange(text);
  if (group === "number") return pageOf(text);
  // Not trimmed: a field that shows it would lose the space somebody types between two words.
  if (group === "text") return text?.trim() ? text : "";
  return text !== undefined && group.includes(text) ? text : group[0];
}

/** What stands in the address for a value: nothing for the default, and for what is none. */
function write(group: ShopQueryGroup, value: unknown): string[] {
  if (value === undefined || value === null) return [];
  if (group === "many") return unique(value as readonly string[]);
  if (group === "range") {
    const [from, to] = value as ShopQueryRange;
    const text = `${limitText(from)}-${limitText(to)}`;
    // By reading it, two ends that are the wrong way round change places.
    return text === "-" ? [] : [readRange(text).map(limitText).join("-")];
  }
  const text = String(read(group, [String(value)]));
  return text === String(read(group, [])) ? [] : [text];
}

/**
 * What an address says. It never throws: what is missing or makes no sense is the default, and what
 * the schema doesn't name is left alone. Values of a "many" group can be anything, since the address
 * is: look them up in what you sell, and leave out those you don't know.
 */
export function readShopQuery<const Schema extends ShopQuerySchema>(
  schema: Schema,
  address: ShopAddress,
): ShopQuery<Schema> {
  const [, params] = takeApart(address);
  return Object.fromEntries(
    Object.entries(schema).map(([name, group]) => [name, read(group, params.getAll(name))]),
  ) as ShopQuery<Schema>;
}

/**
 * The parameters for a query, in the order of the schema and without the defaults, so that one list has
 * one address. Groups you leave out have their default. The parameters of `current` that the schema
 * doesn't name, such as a campaign's, come last.
 */
export function writeShopQuery<const Schema extends ShopQuerySchema>(
  schema: Schema,
  query: ShopQueryChange<Schema>,
  current: ShopAddress = "",
): URLSearchParams {
  const params = new URLSearchParams();
  for (const [name, group] of Object.entries(schema)) {
    for (const text of write(group, query[name])) params.append(name, text);
  }
  for (const [name, text] of takeApart(current)[1]) {
    if (!Object.hasOwn(schema, name)) params.append(name, text);
  }
  return params;
}

/**
 * The query after a change. When something else than the page has changed, the page is 1 again, or
 * people would land on an empty page 7. A group that is changed to `undefined` has its default again.
 * For a list that keeps its query in state; a link takes `shopQueryHref`.
 */
export function changeShopQuery<const Schema extends ShopQuerySchema>(
  schema: Schema,
  query: ShopQuery<Schema>,
  change: ShopQueryChange<Schema>,
): ShopQuery<Schema> {
  const names = Object.keys(schema);
  const next = { ...query, ...change } as ShopQuery<Schema>;
  for (const name of names) {
    if (next[name] === undefined) {
      Object.assign(next, { [name]: read(schema[name] as ShopQueryGroup, []) });
    }
  }
  const moved = names.some((name) => {
    const group = schema[name] as ShopQueryGroup;
    const [before, after] = [query, next].map((one) => write(group, one[name]));
    return group !== "number" && JSON.stringify(before) !== JSON.stringify(after);
  });
  const pages = names.filter((name) => moved && schema[name] === "number" && !(name in change));
  return { ...next, ...Object.fromEntries(pages.map((name) => [name, 1])) };
}

/**
 * The address after a change, for a link: `shopQueryHref(coats, query, { brand: [] })` takes the brands
 * away. `current` is the address people are at. With its path you get a path back; without one, "?"
 * alone is the same page without any filter, where an empty link would change nothing.
 */
export function shopQueryHref<const Schema extends ShopQuerySchema>(
  schema: Schema,
  query: ShopQuery<Schema>,
  change: ShopQueryChange<Schema>,
  current: ShopAddress = "",
): string {
  const [path] = takeApart(current);
  const search = String(writeShopQuery(schema, changeShopQuery(schema, query, change), current));
  return search || !path ? `${path}?${search}` : path;
}
