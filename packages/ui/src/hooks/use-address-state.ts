"use client";

import { useCallback, useInsertionEffect, useRef, useState } from "react";
import { isPlainDate, type PlainDate } from "../lib/date-utils.js";
import { useStore } from "../lib/use-store.js";

// TypeScript has it by itself since 5.4. The type check of an app with an older one reads this file too.
type NoInfer<T> = [T][T extends unknown ? 0 : never];

/** How one value stands in the address. Make it with `addressField`. */
export interface AddressField<T> {
  /** The value while the address has none. It is never written. */
  defaultValue: T;
  /** The value of the parameter's texts, of which there is at least one. `undefined`: broken. */
  read: (texts: readonly string[]) => T | undefined;
  write: (value: T) => readonly string[];
}

// biome-ignore lint/suspicious/noExplicitAny: a field of any type fits, and only `any` goes both ways.
export type AddressFields = Readonly<Record<string, AddressField<any>>>; // eslint-disable-line -- as said above

export type AddressState<Fields extends AddressFields> = {
  [Name in keyof Fields]: Fields[Name] extends AddressField<infer T> ? T : never;
};

/** The query of an address: its text, a `URLSearchParams`, or the object that Next.js gives a page. */
export type AddressSearch =
  string | URLSearchParams | Readonly<Record<string, string | readonly string[] | undefined>>;

export interface AddressOptions<Fields extends AddressFields = AddressFields> {
  /** Stands before every name in the address, so that two tables on a page keep apart: "team-". */
  prefix?: string | undefined;
  /**
   * What goes back to its default when something else changes: `{ page: ["q", "status"] }` starts at
   * page 1 with each new filter.
   */
  resets?: { readonly [Name in keyof Fields]?: readonly (keyof Fields)[] | undefined } | undefined;
}

export interface UseAddressStateOptions<Fields extends AddressFields = AddressFields>
  extends AddressOptions<Fields> {
  /**
   * `"replace"` changes the entry in the browser's history, `"push"` adds one, to which Back returns.
   * Default `"replace"`.
   */
  history?: "replace" | "push" | undefined;
  /** The query as the server has it, for the first render. Without it that shows the defaults. */
  initial?: AddressSearch | undefined;
  /**
   * Writes the address in place of `window.history`: for a router that keeps a state of its own. It
   * gets the new query, `"?page=2"` or `""`, without the hash.
   */
  navigate?: ((search: string, history: "replace" | "push") => void) | undefined;
}

export type SetAddressState<Fields extends AddressFields> = (
  change:
    | Partial<AddressState<Fields>>
    | ((last: AddressState<Fields>) => Partial<AddressState<Fields>>),
  options?: { history?: "replace" | "push" | undefined },
) => void;

/* ---- The kinds of fields ---- */

function text(defaultValue = ""): AddressField<string> {
  return { defaultValue, read: ([first]) => first, write: (value) => [value] };
}

/**
 * A whole number. What is below `min` or above `max` counts as broken. `min` is 1 by default, or the
 * default value where that is lower: a page or a number of rows is never 0.
 */
function integer(
  defaultValue: number,
  {
    min = Math.min(1, defaultValue),
    max = Number.MAX_SAFE_INTEGER,
  }: { min?: number; max?: number } = {},
): AddressField<number> {
  return {
    defaultValue,
    read: ([first = ""]) => {
      const value = /^-?\d+$/.test(first) ? Number(first) : Number.NaN;
      return value >= min && value <= max ? value : undefined;
    },
    write: (value) => [String(value)],
  };
}

/** One of `values`. With `null` as the default, none of them. */
function choice<const T extends string>(
  values: readonly T[],
  defaultValue: NoInfer<T>,
): AddressField<T>;
function choice<const T extends string>(
  values: readonly T[],
  defaultValue: null,
): AddressField<T | null>;
function choice(
  values: readonly string[],
  defaultValue: string | null,
): AddressField<string | null> {
  return {
    defaultValue,
    read: ([first]) => values.find((value) => value === first),
    write: (value) => [value ?? ""],
  };
}

/** Several texts, each once. With `values`, others are dropped. */
function list(defaultValue: readonly string[]): AddressField<string[]>;
function list<const T extends string>(
  defaultValue: readonly NoInfer<T>[],
  options: { values: readonly T[] },
): AddressField<T[]>;
function list(
  defaultValue: readonly string[],
  { values }: { values?: readonly string[] } = {},
): AddressField<string[]> {
  return {
    defaultValue: [...defaultValue],
    read: (texts) => {
      const filled = texts.filter(Boolean);
      const known = [...new Set(filled)].filter((each) => !values || values.includes(each));
      return known.length === 0 && filled.length > 0 ? undefined : known;
    },
    // Empty has to be said where the default isn't.
    write: (value) => (value.length > 0 ? value : [""]),
  };
}

/** A day as "2026-12-24", or `null`. */
function day(defaultValue: PlainDate | null = null): AddressField<PlainDate | null> {
  return {
    defaultValue,
    read: ([first]) => (first === "" ? null : isPlainDate(first) ? first : undefined),
    write: (value) => [value ?? ""],
  };
}

/** Yes or no: `archived=1`. */
function flag(defaultValue = false): AddressField<boolean> {
  const known: Readonly<Record<string, boolean>> = {
    "": true,
    "1": true,
    true: true,
    "0": false,
    false: false,
  };
  return {
    defaultValue,
    read: ([first = ""]) => (Object.hasOwn(known, first) ? known[first] : undefined),
    write: (value) => [value ? "1" : "0"],
  };
}

/** A value of your own. `parse` returns `undefined`, or throws, for what it can't read. */
function custom<T>(
  defaultValue: T,
  { parse, format }: { parse: (text: string) => T | undefined; format: (value: T) => string },
): AddressField<T> {
  return {
    defaultValue,
    read: ([first = ""]) => {
      try {
        return parse(first);
      } catch {
        return undefined;
      }
    },
    write: (value) => [format(value)],
  };
}

/** What can stand in an address. Each takes its default. */
export const addressField = { text, integer, choice, list, day, flag, custom };

/* ---- Between a state and a query ---- */

type Texts = readonly string[];
type Changes = ReadonlyMap<string, Texts>;

function paramsOf(search: AddressSearch): URLSearchParams {
  if (typeof search === "string" || search instanceof URLSearchParams) {
    return new URLSearchParams(search);
  }
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(search)) {
    for (const each of value === undefined ? [] : [value].flat()) params.append(name, each);
  }
  return params;
}

const sameTexts = (a: Texts, b: Texts) =>
  a.length === b.length && a.every((each, i) => each === b[i]);

function read<Fields extends AddressFields>(
  fields: Fields,
  textsOf: (name: string) => Texts,
): AddressState<Fields> {
  const state: Record<string, unknown> = {};
  for (const [name, field] of Object.entries(fields)) {
    const texts = textsOf(name);
    const value = texts.length > 0 ? field.read(texts) : undefined;
    state[name] = value === undefined ? field.defaultValue : value;
  }
  return state as AddressState<Fields>;
}

/** What stands in the address for each field: nothing for a default. */
function textsFor(fields: AddressFields, state: Record<string, unknown>, prefix = ""): Changes {
  return new Map(
    Object.entries(fields).map(([name, field]) => {
      const texts = field.write(state[name]);
      return [prefix + name, sameTexts(texts, field.write(field.defaultValue)) ? [] : texts];
    }),
  );
}

function changed<Fields extends AddressFields>(
  fields: Fields,
  last: AddressState<Fields>,
  change: Partial<AddressState<Fields>>,
  resets: AddressOptions<Fields>["resets"] = {},
): AddressState<Fields> {
  const next = { ...last };
  for (const name of Object.keys(fields) as (keyof Fields)[]) {
    const value = change[name];
    if (value !== undefined) next[name] = value as AddressState<Fields>[keyof Fields];
  }
  const differs = (name: keyof Fields) => {
    const field = fields[name];
    return field !== undefined && !sameTexts(field.write(last[name]), field.write(next[name]));
  };
  const reset = (Object.keys(resets) as (keyof Fields)[]).filter(
    (name) => fields[name] && change[name] === undefined && resets[name]?.some(differs),
  );
  for (const name of reset) next[name] = fields[name]?.defaultValue;
  return next;
}

/** The query with some parameters changed. The text of the others stays as it is. */
function withChanges(search: string, changes: Changes): string {
  const parts = search
    .replace(/^\?/, "")
    .split("&")
    .filter((part) => part && !changes.has([...new URLSearchParams(part).keys()][0] ?? ""));
  for (const [name, texts] of changes) {
    for (const each of texts) {
      // Signs that may stand in a query as they are, and are easier to read so.
      const readable = new URLSearchParams([[name, each]])
        .toString()
        .replace(/%(?:2C|3A|2F|40)/g, decodeURIComponent);
      parts.push(readable);
    }
  }
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

/** Reads the fields from a query, on a server too. What is missing or broken is the default. */
export function readAddress<Fields extends AddressFields>(
  fields: Fields,
  search: AddressSearch,
  { prefix = "" }: Pick<AddressOptions, "prefix"> = {},
): AddressState<Fields> {
  const params = paramsOf(search);
  return read(fields, (name) => params.getAll(prefix + name));
}

/**
 * The query with some fields changed, for a link: `"?status=late&page=2"`, or `""` when nothing is left
 * to say. What else stands in `search` stays.
 */
export function writeAddress<Fields extends AddressFields>(
  fields: Fields,
  change: Partial<AddressState<NoInfer<Fields>>>,
  search: AddressSearch = "",
  { prefix, resets }: AddressOptions<NoInfer<Fields>> = {},
): string {
  const next = changed(fields, readAddress(fields, search, { prefix }), change, resets);
  const text = typeof search === "string" ? search : paramsOf(search).toString();
  return withChanges(text, textsFor(fields, next, prefix));
}

/* ---- The address of the window ---- */

type Navigate = UseAddressStateOptions["navigate"];

/** Safari refuses more than 100 writes in 30 seconds, Chrome 200. A letter typed isn't worth one. */
const WRITE_AFTER = 300;
/** After a refusal. */
const WRITE_AGAIN = 2000;

/** What is on its way into the address. Every hook on the page already sees it. */
interface Pending {
  /** Another page is no place for it. */
  path: string;
  changes: Map<string, Texts>;
  navigate: Navigate;
  /** The query when a router got it: the address follows when the router is ready. */
  sentFrom: string | undefined;
  /** Whether something came after that. */
  more: boolean;
}

let pending: Pending | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let writing = false;
const listeners = new Set<() => void>();

const tell = () => {
  for (const listener of [...listeners]) listener();
};

function livePending(): Pending | undefined {
  if (!pending || pending.path !== location.pathname) return undefined;
  const { sentFrom, more } = pending;
  if (sentFrom !== undefined && !more && location.search !== sentFrom) {
    // The router has it. Kept, it would show again whenever the address is what it was before.
    drop();
    return undefined;
  }
  return pending;
}

const currentSearch = () => {
  const live = livePending();
  return live ? withChanges(location.search, live.changes) : location.search;
};

function drop() {
  clearTimeout(timer);
  pending = undefined;
}

/** What the entry in the history keeps, for the entry that takes its place. */
function keptState(): unknown {
  const state: unknown = history.state;
  if (state === null || typeof state !== "object" || !("__NA" in state)) return state;
  // Next.js takes a change with its own mark for one of its own, and its router would never hear of
  // it. Without the mark it follows, and puts the mark back.
  // eslint-disable-next-line -- it is only kept out of the rest
  const { __NA, ...rest } = state;
  return rest;
}

/** Whether the browser, or the router, has taken it. */
function write(search: string, mode: "replace" | "push", navigate: Navigate): boolean {
  if (navigate) {
    navigate(search, mode);
    return true;
  }
  const url = new URL(location.href);
  url.search = search;
  writing = true;
  try {
    if (mode === "push") history.pushState(null, "", url.href);
    else history.replaceState(keptState(), "", url.href);
    return true;
  } catch {
    // Too many writes, or a page without an address of its own.
    return false;
  } finally {
    writing = false;
  }
}

function writeLater(after: number) {
  clearTimeout(timer);
  timer = setTimeout(writePending, after);
}

function writePending() {
  clearTimeout(timer);
  const live = livePending();
  if (!live) {
    drop();
    return;
  }
  if (live.sentFrom !== undefined && !live.more) return;
  const search = currentSearch();
  if (search === location.search) {
    drop();
    return;
  }
  if (live.navigate) {
    live.sentFrom = location.search;
    live.more = false;
    write(search, "replace", live.navigate);
  } else if (write(search, "replace", undefined)) drop();
  else writeLater(WRITE_AGAIN);
}

function change(changes: Changes, mode: "replace" | "push", navigate: Navigate) {
  // What was typed last belongs to the entry that Back returns to.
  if (mode === "push") writePending();
  const live = livePending();
  const search = withChanges(currentSearch(), changes);
  const next: Pending = {
    path: location.pathname,
    changes: new Map([...(live?.changes ?? []), ...changes]),
    navigate,
    sentFrom: live?.sentFrom,
    more: true,
  };
  if (mode === "push") {
    if (navigate) pending = { ...next, sentFrom: location.search, more: false };
    if (write(search, "push", navigate)) {
      if (!navigate) drop();
      tell();
      return;
    }
  }
  pending = next;
  writeLater(mode === "push" ? WRITE_AGAIN : WRITE_AFTER);
  tell();
}

const onBack = () => {
  drop();
  tell();
};

const onEntry = (event: Event) => {
  if (writing) return;
  const { navigationType } = event as Event & { navigationType?: string | null };
  if (navigationType !== "replace") {
    if (pending?.sentFrom !== undefined && pending.more) pending.sentFrom = undefined;
    else drop();
  }
  // Next.js writes the address while React commits, and nothing may render then.
  queueMicrotask(tell);
};

// A link that is pressed, and a page that is left, come before the timer.
const events = [
  ["popstate", onBack],
  ["pagehide", writePending],
  ["click", writePending],
] as const;

/** Tells of links and routers that change the query. Older browsers don't have it. */
const navigationOf = () => (window as { navigation?: EventTarget }).navigation;

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    for (const [name, handler] of events) window.addEventListener(name, handler, true);
    navigationOf()?.addEventListener("currententrychange", onEntry);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    for (const [name, handler] of events) window.removeEventListener(name, handler, true);
    navigationOf()?.removeEventListener("currententrychange", onEntry);
  };
}

/**
 * State that lives in the address: filters, sorting, a tab, a page. Back, a reload and a copied link
 * find it again. A default is left out, and a broken value counts as the default. Changes show at once
 * and are written 300 ms after the last one, or at once with `history: "push"`.
 */
export function useAddressState<Fields extends AddressFields>(
  fields: Fields,
  options: UseAddressStateOptions<NoInfer<Fields>> = {},
): [state: AddressState<Fields>, setState: SetAddressState<Fields>] {
  const { prefix = "", initial = "" } = options;
  const names = Object.keys(fields);
  // Only our own parameters, so that the others can change without a render.
  const own = (search: AddressSearch) => {
    const params = paramsOf(search);
    return JSON.stringify(names.map((name) => params.getAll(prefix + name)));
  };
  const texts: Texts[] = JSON.parse(
    useStore(
      subscribe,
      () => own(currentSearch()),
      () => own(initial),
    ),
  );
  const next = read(fields, (name) => texts[names.indexOf(name)] ?? []);

  // A list or an object stays the same one until it changes, and so does the state.
  const [kept, setKept] = useState(next);
  let state = kept;
  const isKept = (name: string) => {
    const field = fields[name];
    if (!field || !Object.hasOwn(kept, name)) return false;
    return (
      Object.is(kept[name], next[name]) ||
      sameTexts(field.write(kept[name]), field.write(next[name]))
    );
  };
  if (Object.keys(kept).length !== names.length || !names.every(isKept)) {
    state = Object.fromEntries(
      names.map((name) => [name, isKept(name) ? kept[name] : next[name]]),
    ) as AddressState<Fields>;
    setKept(state);
  }

  const latest = useRef({ fields, options });
  // Before all other effects, whose code may call setState.
  useInsertionEffect(() => {
    latest.current = { fields, options };
  });
  const setState = useCallback<SetAddressState<Fields>>((asked, { history } = {}) => {
    const { fields, options } = latest.current;
    const { prefix = "", resets, navigate, history: usual = "replace" } = options;
    const last = readAddress(fields, currentSearch(), { prefix });
    const wanted = typeof asked === "function" ? asked(last) : asked;
    const before = textsFor(fields, last, prefix);
    const after = textsFor(fields, changed(fields, last, wanted, resets), prefix);
    if ([...after].every(([name, texts]) => sameTexts(texts, before.get(name) ?? []))) return;
    change(after, history ?? usual, navigate);
  }, []);

  return [state, setState];
}
