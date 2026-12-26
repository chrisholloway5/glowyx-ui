/** What a value is, for its colour and for the word that a screen reader gets. */
export type JsonKind =
  | "object"
  | "list"
  | "part"
  | "text"
  | "number"
  | "boolean"
  | "null"
  | "date"
  | "function"
  | "circular"
  | "other";

/** A line of the tree. */
export interface JsonNode {
  /** Its place, such as `items[0].name`. No other node has it. `"."` is the whole. */
  id: string;
  /** Its key, or the number of its place in a list. Empty for the whole. */
  name: string;
  /** Whether `name` is a number that a list gives, and no word of the data. */
  isIndex: boolean;
  kind: JsonKind;
  value: unknown;
  parent: JsonNode | null;
  /** How many entries it has. 0 for what can't be opened. */
  size: number;
}

export interface JsonTree {
  root: JsonNode;
  /** Made when they are asked for, and kept: most of a large answer is never opened. */
  childrenOf: (node: JsonNode) => readonly JsonNode[];
}

/** The place of the whole. No key can have it: one with a dot in it is quoted. */
export const WHOLE = ".";

// ---- Reading a text.

/** A number that JavaScript would change: it has too many digits, or is written as `1.0` or `1e3`. */
export class JsonNumber {
  readonly text: string;
  constructor(text: string) {
    this.text = text;
  }
  toString(): string {
    return this.text;
  }
}

/** Where a text stops being JSON. */
export interface JsonFault {
  offset: number;
  /** Both from 1. */
  line: number;
  column: number;
}

const space = /[ \t\n\r]*/y;
// Any sign from the space on, but a quote and a backslash, which has something after it.
const signs = /(?:[ !#-[\]-\u{10ffff}]|\\(?:["\\/bfnrt]|u[\da-fA-F]{4}))*/uy;
const string = new RegExp(`"${signs.source}"`, "uy");
const number = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const word = /true|false|null/y;
const words: Readonly<Record<string, unknown>> = { true: true, false: false, null: null };

/** Written this way also for `__proto__`, which would be no key with a plain `=`. */
const put = (target: object, key: string, value: unknown) =>
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  });

/**
 * Reads JSON as `JSON.parse` does, but keeps the digits of every number, and says in every browser where
 * the fault is. It doesn't call itself: a text of ten thousand brackets would overflow the stack.
 */
export function parseJson(text: string): { value: unknown } | { fault: JsonFault } {
  let at = 0;
  const take = (pattern: RegExp): string | undefined => {
    pattern.lastIndex = at;
    const found = pattern.exec(text)?.[0];
    if (found !== undefined) at += found.length;
    return found;
  };
  const fault = (): { fault: JsonFault } => {
    const before = text.slice(0, at).split(/\r\n?|\n/);
    return {
      fault: { offset: at, line: before.length, column: (before.at(-1)?.length ?? 0) + 1 },
    };
  };
  /** Goes as far into a string or a word as it is right, so that the fault is where it breaks. */
  const breaks = () => {
    if (text[at] === '"') {
      at += 1;
      take(signs);
    } else if (text[at] === "-") at += 1;
    else {
      const start = Object.keys(words).find((one) => one[0] === text[at]) ?? "";
      let same = 0;
      while (same < start.length && text[at + same] === start[same]) same += 1;
      at += same;
    }
    return fault();
  };

  /** The lists and objects that are open. */
  const open: { target: unknown[] | object; key: string }[] = [];
  let result: unknown;
  const settle = (value: unknown) => {
    const inner = open.at(-1);
    if (!inner) result = value;
    else if (Array.isArray(inner.target)) inner.target.push(value);
    else put(inner.target, inner.key, value);
  };
  /** Reads `"key":`, and says whether it is there. */
  const readKey = (inner: { key: string }) => {
    const key = take(string);
    if (key === undefined) return false;
    inner.key = JSON.parse(key);
    take(space);
    if (text[at] !== ":") return false;
    at += 1;
    return true;
  };

  // The byte order mark that some programs put in front.
  if (text.startsWith("\ufeff")) at = 1;
  for (;;) {
    take(space);
    const sign = text[at];
    if (sign === "[" || sign === "{") {
      const target = sign === "[" ? [] : {};
      settle(target);
      at += 1;
      take(space);
      if (text[at] === (sign === "[" ? "]" : "}")) at += 1;
      else {
        const inner = { target, key: "" };
        open.push(inner);
        if (sign === "{" && !readKey(inner)) return text[at] === '"' ? breaks() : fault();
        continue;
      }
    } else {
      const quoted = take(string);
      const digits = quoted === undefined ? take(number) : undefined;
      const named = quoted ?? digits ?? take(word);
      if (named === undefined) return breaks();
      if (quoted !== undefined) settle(JSON.parse(quoted));
      else if (digits !== undefined) {
        settle(String(Number(digits)) === digits ? Number(digits) : new JsonNumber(digits));
      } else settle(words[named]);
    }
    // A value has ended. What it stands in goes on with a comma, or ends too.
    for (;;) {
      take(space);
      const inner = open.at(-1);
      if (!inner) return at === text.length ? { value: result } : fault();
      const isList = Array.isArray(inner.target);
      if (text[at] === ",") {
        at += 1;
        take(space);
        if (!isList && !readKey(inner)) return text[at] === '"' ? breaks() : fault();
        break;
      }
      if (text[at] !== (isList ? "]" : "}")) return fault();
      at += 1;
      open.pop();
    }
  }
}

// ---- The tree.

const isList = (value: unknown): value is ArrayLike<unknown> =>
  Array.isArray(value) || (ArrayBuffer.isView(value) && !(value instanceof DataView));

/** An object that says itself what it is, as an address, an error or a regular expression does. */
const saysItself = (value: object) =>
  Object.keys(value).length === 0 &&
  typeof value.toString === "function" &&
  value.toString !== Object.prototype.toString;

function kindOf(value: unknown): JsonKind {
  if (value === null) return "null";
  switch (typeof value) {
    case "string":
      return "text";
    case "number":
    case "bigint":
      return "number";
    case "boolean":
    case "function":
      return typeof value as "boolean" | "function";
    case "object":
      break;
    default:
      return "other";
  }
  if (value instanceof JsonNumber) return "number";
  if (value instanceof Date) return "date";
  if (isList(value) || value instanceof Set) return "list";
  return value instanceof Map || !saysItself(value as object) ? "object" : "other";
}

type Entry = readonly [name: string, value: unknown, place: string, isIndex: boolean];

const plainKey = /^[\p{L}_$][\p{L}\p{N}_$]*$/u;
const placeOf = (key: string) => (plainKey.test(key) ? `.${key}` : `[${JSON.stringify(key)}]`);

/** A key of a map can be anything. One that is no text or number is known by its place. */
function entryOfMap([key, value]: [unknown, unknown], at: number): Entry {
  if (typeof key === "string") return [key, value, placeOf(key), false];
  if (typeof key === "number") return [String(key), value, `[${key}]`, false];
  return [String(key), value, `[#${at}]`, false];
}

/** What a getter gives, or the error that it throws. */
function read(target: object, key: string): unknown {
  try {
    return (target as Record<string, unknown>)[key];
  } catch (error) {
    return error;
  }
}

const isCircle = (value: unknown, parent: JsonNode | null) => {
  for (let above = parent; above; above = above.parent) {
    if (above.value === value && above.kind !== "part") return above;
  }
  return null;
};

/** A part of a long list: `value` is the list, and the entries are those from `from` to before `to`. */
interface Part extends JsonNode {
  from: number;
  to: number;
}

export interface JsonTreeOptions {
  /** A longer list opens in parts of so many. */
  pageSize: number;
  sortKeys: boolean;
}

/** The tree of a value. Every line knows its place and what it stands in. */
export function jsonTree(value: unknown, { pageSize, sortKeys }: JsonTreeOptions): JsonTree {
  const page = Math.max(2, Math.floor(pageSize) || 100);
  const known = new WeakMap<JsonNode, readonly JsonNode[]>();

  function nodeOf(own: Entry | null, item: unknown, parent: JsonNode | null): JsonNode {
    const [name = "", , place = "", isIndex = false] = own ?? [];
    // A part has no place of its own in the data: what is in it stands in the list.
    const above = parent?.kind === "part" ? parent.parent : parent;
    const id = !above
      ? WHOLE
      : above.id === WHOLE
        ? place.replace(/^\./, "")
        : `${above.id}${place}`;
    const isObject = typeof item === "object" && item !== null;
    const circle = isObject ? isCircle(item, parent) : null;
    if (circle) {
      return { id, name, isIndex, kind: "circular", value: circle.id, parent, size: 0 };
    }
    const kind = kindOf(item);
    return { id, name, isIndex, kind, value: item, parent, size: sizeOf(item, kind) };
  }

  function sizeOf(item: unknown, kind: JsonKind): number {
    if (kind !== "object" && kind !== "list") return 0;
    if (item instanceof Map || item instanceof Set) return item.size;
    return isList(item) ? item.length : Object.keys(item as object).length;
  }

  function make(node: JsonNode): JsonNode[] {
    const { value: own, kind, size, id } = node;
    if (size === 0) return [];
    if (kind === "object") {
      let entries: Entry[];
      if (own instanceof Map) entries = [...own].map(entryOfMap);
      else {
        const keys = Object.keys(own as object);
        entries = keys.map((key) => [key, read(own as object, key), placeOf(key), false]);
      }
      if (sortKeys) entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      return entries.map((entry) => nodeOf(entry, entry[1], node));
    }
    const list = own instanceof Set ? [...own] : (own as ArrayLike<unknown>);
    const { from, to } = kind === "part" ? (node as Part) : { from: 0, to: size };
    if (kind === "list" && size > page) {
      return Array.from({ length: Math.ceil(size / page) }, (_, i): Part => {
        const [first, end] = [i * page, Math.min(size, (i + 1) * page)];
        const name = `${first} \u2026 ${end - 1}`;
        const place = `${id === WHOLE ? "" : id}[${first}\u2026${end - 1}]`;
        return {
          id: place,
          name,
          isIndex: true,
          kind: "part",
          value: own,
          parent: node,
          size: end - first,
          from: first,
          to: end,
        };
      });
    }
    return Array.from({ length: to - from }, (_, i) => {
      const at = from + i;
      return nodeOf([String(at), null, `[${at}]`, true], list[at], node);
    });
  }

  return {
    root: nodeOf(null, value, null),
    childrenOf(node) {
      let children = known.get(node);
      if (!children) {
        children = make(node);
        known.set(node, children);
      }
      return children;
    },
  };
}

/** The value of a line, as others know it: a part is a list of its own, a long number a text. */
export function plainValue(node: JsonNode): unknown {
  if (node.value instanceof JsonNumber) return node.value.text;
  if (node.kind !== "part") return node.value;
  const list = node.value instanceof Set ? [...node.value] : (node.value as ArrayLike<unknown>);
  return Array.prototype.slice.call(list, (node as Part).from, (node as Part).to);
}

/** How code gets at a line, from the name that the whole has there. Empty for a whole without one. */
export function pathOf(node: JsonNode, rootName = ""): string {
  if (node.kind === "part") {
    const { parent, from, to } = node as Part;
    return `${pathOf(parent as JsonNode, rootName)}.slice(${from}, ${to})`;
  }
  if (node.id === WHOLE) return rootName;
  return rootName && !node.id.startsWith("[") ? `${rootName}.${node.id}` : rootName + node.id;
}

/** How a value without entries is written. A text comes without its quotes. */
export function writtenValue({ value, kind }: JsonNode): string {
  if (kind === "date") {
    const time = (value as Date).getTime();
    return Number.isNaN(time) ? "Invalid Date" : (value as Date).toISOString();
  }
  if (kind === "function") return `\u0192 ${(value as { name: string }).name || "anonymous"}()`;
  if (typeof value === "bigint") return `${value}n`;
  if (Object.is(value, -0)) return "-0";
  try {
    return String(value);
  } catch {
    // An object may have a toString that throws.
    return Object.prototype.toString.call(value);
  }
}

// ---- Copying.

/** The value as JSON, indented by two. What JSON doesn't know is written as a text, or left out as `JSON.stringify` does. */
export function jsonText(value: unknown): string {
  const above: unknown[] = [];
  function write(item: unknown, indent: string): string | undefined {
    if (item instanceof JsonNumber) return item.text;
    if (typeof item === "bigint") return String(item);
    const kind = kindOf(item);
    if (kind === "function" || item === undefined || typeof item === "symbol") return undefined;
    if (kind === "date")
      return Number.isNaN((item as Date).getTime()) ? "null" : JSON.stringify(item);
    if (kind === "other") {
      return JSON.stringify(writtenValue({ value: item, kind } as JsonNode));
    }
    if (kind !== "object" && kind !== "list") return JSON.stringify(item);
    if (above.includes(item)) return '"[circular]"';
    above.push(item);
    const inner = `${indent}  `;
    let lines: string[];
    if (kind === "list") {
      const list = Array.from(item as Iterable<unknown>);
      lines = list.map((one) => write(one, inner) ?? "null");
    } else {
      const entries: Iterable<[unknown, unknown]> =
        item instanceof Map
          ? item
          : Object.keys(item as object).map((key) => [key, read(item as object, key)]);
      lines = Array.from(entries).flatMap(([key, one]) => {
        const text = write(one, inner);
        return text === undefined ? [] : [`${JSON.stringify(String(key))}: ${text}`];
      });
    }
    above.pop();
    const [first, last] = kind === "list" ? "[]" : "{}";
    if (lines.length === 0) return `${first}${last}`;
    return `${first}\n${inner}${lines.join(`,\n${inner}`)}\n${indent}${last}`;
  }
  return write(value, "") ?? String(value);
}
