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
// Without a group around it: a browser remembers the way back out of each turn of one, and a picture of
// five megabytes in one text would be too much for it.
// biome-ignore lint/suspicious/noControlCharactersInRegex: a text in JSON holds no control sign, so they end it.
const plainSigns = /[^"\\\u0000-\u001f]*/y; // eslint-disable-line -- as said above
const escaped = /\\(?:["\\/bfnrt]|u[\da-fA-F]{4})/y;
const number = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const word = /true|false|null/y;
const words: Readonly<Record<string, unknown>> = { true: true, false: false, null: null };

/** Written this way for `__proto__`, which would be no key with a plain `=`. */
function put(target: Record<string, unknown>, key: string, value: unknown) {
  if (key !== "__proto__") target[key] = value;
  else {
    const own = { value, enumerable: true, writable: true, configurable: true };
    Object.defineProperty(target, key, own);
  }
}

/**
 * Reads JSON as `JSON.parse` does, but keeps the digits of every number, and says in every browser where
 * the fault is. It doesn't call itself: a text of ten thousand brackets would overflow the stack.
 */
export function parseJson(text: string): { value: unknown } | { fault: JsonFault } {
  // The byte order mark that some programs put in front, which nobody sees.
  const start = text.startsWith("\ufeff") ? 1 : 0;
  let at = start;
  const take = (pattern: RegExp): string | undefined => {
    pattern.lastIndex = at;
    const found = pattern.exec(text)?.[0];
    if (found !== undefined) at += found.length;
    return found;
  };
  const fault = (): { fault: JsonFault } => {
    const before = text.slice(start, at).split(/\r\n?|\n/);
    return {
      fault: { offset: at, line: before.length, column: (before.at(-1)?.length ?? 0) + 1 },
    };
  };
  /** Goes to where the signs of a string end, and says whether all of them were plain. */
  const passSigns = () => {
    let isPlain = true;
    take(plainSigns);
    while (take(escaped) !== undefined) {
      isPlain = false;
      take(plainSigns);
    }
    return isPlain;
  };
  const readString = (): string | undefined => {
    if (text[at] !== '"') return undefined;
    const start = at;
    at += 1;
    const isPlain = passSigns();
    if (text[at] !== '"') {
      at = start;
      return undefined;
    }
    at += 1;
    return isPlain ? text.slice(start + 1, at - 1) : JSON.parse(text.slice(start, at));
  };
  /** Goes as far into a string or a word as it is right, so that the fault is where it breaks. */
  const breaks = () => {
    if (text[at] === '"') {
      at += 1;
      passSigns();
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
  const open: { target: unknown[] | Record<string, unknown>; key: string }[] = [];
  let result: unknown;
  const settle = (value: unknown) => {
    const inner = open.at(-1);
    if (!inner) result = value;
    else if (Array.isArray(inner.target)) inner.target.push(value);
    else put(inner.target, inner.key, value);
  };
  /** Reads `"key":`, and says whether it is there. */
  const readKey = (inner: { key: string }) => {
    const key = readString();
    if (key === undefined) return false;
    inner.key = key;
    take(space);
    if (text[at] !== ":") return false;
    at += 1;
    return true;
  };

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
      const string = readString();
      const digits = string === undefined ? take(number) : undefined;
      const named = string === undefined && digits === undefined ? take(word) : undefined;
      if (string !== undefined) settle(string);
      else if (digits !== undefined) {
        const read = Number(digits);
        settle(String(read) === digits ? read : new JsonNumber(digits));
      } else if (named !== undefined) settle(words[named]);
      else return breaks();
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

/** An object may have a toString that throws, or none at all. */
function wordOf(value: unknown): string {
  try {
    return String(value);
  } catch {
    return Object.prototype.toString.call(value);
  }
}

/** A key of a map can be anything. One that is no text or number is known by its place. */
function entryOfMap([key, value]: [unknown, unknown], at: number): Entry {
  if (typeof key === "string") return [key, value, placeOf(key), false];
  if (typeof key === "number") return [String(key), value, `[${key}]`, false];
  return [wordOf(key), value, `[#${at}]`, false];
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
  return wordOf(value);
}

// ---- Copying.

/** Deeper than so many levels the lines stand in no further: the spaces alone would fill the memory. */
const DEEPEST = 200;

/** What is written for a value that holds no others, and undefined for what JSON leaves out. */
function plainText(item: unknown, kind: JsonKind): string | undefined {
  if (item instanceof JsonNumber) return item.text;
  if (typeof item === "bigint") return String(item);
  if (kind === "function" || item === undefined || typeof item === "symbol") return undefined;
  if (kind === "date")
    return Number.isNaN((item as Date).getTime()) ? "null" : JSON.stringify(item);
  if (kind === "other") return JSON.stringify(writtenValue({ value: item, kind } as JsonNode));
  return JSON.stringify(item);
}

/**
 * The value as JSON, indented by two. What JSON doesn't know is written as a text, or left out as
 * `JSON.stringify` does. Like `parseJson` it doesn't call itself.
 */
export function jsonText(value: unknown): string {
  /** What is being written, from the outside in. */
  const open: {
    item: unknown;
    entries: Iterator<[unknown, unknown]>;
    isList: boolean;
    count: number;
  }[] = [];
  const above = new Set<unknown>();
  let text = "";
  /** Writes a value, or its first bracket, and says whether there was something to write. */
  const begin = (item: unknown, before: string): boolean => {
    const kind = kindOf(item);
    if (kind !== "object" && kind !== "list") {
      const own = plainText(item, kind);
      if (own !== undefined) text += before + own;
      return own !== undefined;
    }
    if (above.has(item)) text += `${before}"[circular]"`;
    else {
      const isList = kind === "list";
      const entries: Iterable<[unknown, unknown]> = isList
        ? Array.from(item as Iterable<unknown>, (one): [unknown, unknown] => [null, one])
        : item instanceof Map
          ? item
          : Object.keys(item as object).map((key) => [key, read(item as object, key)]);
      text += before + (isList ? "[" : "{");
      above.add(item);
      open.push({ item, entries: entries[Symbol.iterator](), isList, count: 0 });
    }
    return true;
  };
  const line = () => `\n${"  ".repeat(Math.min(open.length, DEEPEST))}`;

  if (!begin(value, "")) return String(value);
  for (let inner = open.at(-1); inner; inner = open.at(-1)) {
    const { item, entries, isList, count } = inner;
    const next = entries.next();
    if (next.done) {
      open.pop();
      above.delete(item);
      if (count > 0) text += line();
      text += isList ? "]" : "}";
      continue;
    }
    const [key, one] = next.value;
    const before = `${count > 0 ? "," : ""}${line()}${isList ? "" : `${JSON.stringify(wordOf(key))}: `}`;
    if (begin(one, before)) inner.count += 1;
    else if (isList) {
      text += `${before}null`;
      inner.count += 1;
    }
  }
  return text;
}
