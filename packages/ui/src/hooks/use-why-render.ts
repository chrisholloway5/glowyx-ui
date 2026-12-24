"use client";

import { useEffect, useRef } from "react";

/** One of the named values that isn't what it was at the render before. */
export interface WhyRenderChange {
  /** Its name, with the way to what differs inside it: `user.address.city`. */
  name: string;
  /**
   * `"changed"` for another value, `"same"` for a new object or function that is equal to the old
   * one, `"unknown"` for one that is too large to tell, or can't be read.
   */
  kind: "changed" | "same" | "unknown";
  /** What to read: `1 → 2`, or `new object, same content`. */
  text: string;
}

export interface UseWhyRenderOptions {
  /**
   * Gets each line, and the changes in it one by one. Default `console.info`, with the line alone.
   * With a function of your own the hook works in production too.
   */
  log?: ((line: string, changes: readonly WhyRenderChange[]) => void) | undefined;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** How deep, and how many entries of each value, are compared. A long list mustn't hang the page. */
const LEVELS = 4;
const ENTRIES = 500;

// How sure it is that two values are alike. The worst of their parts counts.
const SAME = 0;
/** Alike but for new functions with the same code, which may still remember other values. */
const SAME_CODE = 1;
const UNKNOWN = 2;
const DIFFERENT = 3;

interface Search {
  left: number;
  seen: Map<object, object>;
  /** The first difference: the way to it, and both sides. */
  found?: { path: string[]; from: unknown; to: unknown } | undefined;
}

type Parts = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is object => typeof value === "object" && value !== null;
const isElement = (value: object): value is { type: unknown; key: unknown; props: unknown } =>
  "$$typeof" in value && "props" in value;

/** What a value is made of, or `undefined` for one that keeps it to itself: a class, an element. */
function partsOf(value: object): Parts | undefined {
  if (Array.isArray(value)) return value as unknown as Parts;
  // By its keys if they are words: they name the place, and tell a secret.
  if (value instanceof Map && [...value.keys()].every((key) => typeof key === "string")) {
    return Object.fromEntries(value);
  }
  if (value instanceof Map || value instanceof Set) return [...value] as unknown as Parts;
  // Not its owner, which leads through all of React's own tree.
  if (isElement(value)) return { type: value.type, key: value.key, props: value.props };
  const prototype = Object.getPrototypeOf(value);
  const plain = prototype === null || Object.getPrototypeOf(prototype) === null;
  return plain ? (value as Parts) : undefined;
}

function compare(from: unknown, to: unknown, path: string[], search: Search): number {
  if (Object.is(from, to)) return SAME;
  const differs = () => {
    search.found = { path, from, to };
    return DIFFERENT;
  };
  if (typeof from === "function" && typeof to === "function") {
    const code = String(from);
    // Every bound function has the same text.
    return code === String(to) && !code.includes("[native code]") ? SAME_CODE : differs();
  }
  if (!isObject(from) || !isObject(to)) return differs();
  if (Object.getPrototypeOf(from) !== Object.getPrototypeOf(to)) return differs();
  if (from instanceof Date) return +from === +(to as Date) ? SAME : differs();
  const before = partsOf(from);
  const after = partsOf(to);
  if (!before || !after) return differs();
  // Met before: on the way round a circle, or in another place. It counts there.
  if (search.seen.get(from) === to) return SAME;
  if (path.length > LEVELS) return UNKNOWN;
  search.seen.set(from, to);

  if (Array.isArray(before) && Array.isArray(after) && before.length !== after.length) {
    search.found = { path: [...path, "length"], from: before.length, to: after.length };
    return DIFFERENT;
  }
  let worst = SAME;
  const visit = (key: string) => {
    search.left -= 1;
    worst = Math.max(worst, compare(before[key], after[key], [...path, key], search));
  };
  // A loop with a number: the names of a hundred thousand entries would take a while by themselves.
  if (Array.isArray(after)) {
    for (let at = 0; at < after.length && worst < DIFFERENT; at++) {
      if (search.left <= 0) return Math.max(worst, UNKNOWN);
      visit(String(at));
    }
    return worst;
  }
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (search.left <= 0) return Math.max(worst, UNKNOWN);
    // One that is there and undefined isn't the same as none, but nobody asks for that here.
    visit(key);
    if (worst === DIFFERENT) break;
  }
  return worst;
}

const SECRET =
  /passw(or)?d|passphrase|passcode|secret|token|api[-_]?key|private[-_]?key|credential|authorization|cookie|^(pin|otp|pwd|cvc|cvv)$/i;
const DOTS = "••••";

const cut = (text: string, length: number) =>
  text.length > length ? `${text.slice(0, length)}…` : text;

/** A value in a few words. What stands in an object is only shown on the first level. */
function show(value: unknown, inside = false): string {
  if (typeof value === "string") return JSON.stringify(cut(value, 40));
  if (typeof value === "function") return `function ${value.name || "without a name"}`;
  if (typeof value === "bigint") return `${value}n`;
  if (!isObject(value)) return String(value);
  if (value instanceof Date) return Number.isNaN(+value) ? "no valid date" : value.toISOString();
  if (value instanceof Map || value instanceof Set) {
    return `${value.constructor.name} of ${value.size}`;
  }
  if (isElement(value)) {
    const { type } = value;
    const name =
      typeof type === "string" ? type : ((type as { name?: string } | null)?.name ?? "element");
    return `<${name || "element"}>`;
  }
  const parts = partsOf(value);
  if (!parts) return value.constructor?.name || "object";
  const list = Array.isArray(value);
  const keys = list ? value.slice(0, 3).map((_, at) => `${at}`) : Object.keys(value);
  const count = list ? value.length : keys.length;
  if (count === 0) return list ? "[]" : "{}";
  if (inside) return list ? `[${count}]` : "{…}";
  const shown = keys.slice(0, 3).map((key) => {
    const text = SECRET.test(key) ? DOTS : show(parts[key], true);
    return list ? text : `${key}: ${text}`;
  });
  if (count > 3) shown.push("…");
  return list ? `[${shown.join(", ")}]` : `{ ${shown.join(", ")} }`;
}

function whatKind(value: unknown): string {
  if (typeof value === "function") return "function";
  if (Array.isArray(value)) return "array";
  return isObject(value) && isElement(value) ? "element" : "object";
}

function changeOf(name: string, from: unknown, to: unknown): WhyRenderChange | undefined {
  if (Object.is(from, to)) return undefined;
  try {
    return describe(name, from, to);
  } catch {
    // A getter or a proxy that throws. It mustn't take the component with it.
    return { name, kind: "unknown", text: "can't be read" };
  }
}

function describe(name: string, from: unknown, to: unknown): WhyRenderChange {
  const search: Search = { left: ENTRIES, seen: new Map() };
  const level = compare(from, to, [name], search);
  const what = whatKind(to);
  if (level === UNKNOWN)
    return { name, kind: "unknown", text: `new ${what}, too large to compare` };
  if (level < DIFFERENT) {
    const alike =
      level === SAME
        ? "same content"
        : what === "function"
          ? "same code"
          : "same but for new functions in it";
    return { name, kind: "same", text: `new ${what}, ${alike}` };
  }
  const { path, ...sides } = search.found ?? { path: [name], from, to };
  const place = path.join(".");
  if (path.some((key) => SECRET.test(key))) {
    return { name: place, kind: "changed", text: `${DOTS} → ${DOTS}` };
  }
  const old = show(sides.from);
  const now = show(sides.to);
  // Two of a class, or two texts that differ further on than is shown.
  const text = old === now ? `another ${now}` : `${old} → ${now}`;
  return { name: place, kind: "changed", text };
}

/**
 * Writes to the console why the component it stands in rendered: which of `values` changed, from what
 * to what, and which are new objects with the same content. Pass the props and whatever state counts:
 * `useWhyRender("Row", { ...props, open })`.
 *
 * For looking for something, not for keeping. In production it writes nothing, unless you pass a `log`.
 */
export function useWhyRender(
  name: string,
  values: Readonly<Record<string, unknown>>,
  { log }: UseWhyRenderOptions = {},
): void {
  // Or the React Compiler would keep the empty object below for ever.
  "use no memo";
  const last = useRef<{ render: object; count: number; values: typeof values } | null>(null);
  // Tells one render from another. The values can't: a render by state gets the same props again.
  const render = {};

  // After the commit, so that a render that React threw away isn't there. No dependencies on purpose.
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && !log) return;
    const before = last.current;
    // StrictMode runs the first effect twice, and a page that was hidden runs it again.
    if (before?.render === render) return;
    const count = (before?.count ?? 0) + 1;
    last.current = { render, count, values };

    const changes: WhyRenderChange[] = [];
    if (before) {
      for (const key of new Set([...Object.keys(before.values), ...Object.keys(values)])) {
        const change = changeOf(key, before.values[key], values[key]);
        if (change) changes.push(change);
      }
    }
    const why = !before
      ? "the first one"
      : changes.map((change) => `${change.name} ${change.text}`).join("; ") ||
        "nothing you named has changed, so it was other state, a context or the parent";
    const line = `${name}, render ${count}: ${why}`;
    if (log) log(line, changes);
    else console.info(line);
  });
}
