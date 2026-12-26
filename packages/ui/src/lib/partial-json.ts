/**
 * What can be there of a `T` whose JSON is still arriving: any key may be missing, a list may be short,
 * and a string may end in the middle, so that one of a few words is just a string for now.
 */
export type PartialJsonValue<T> = T extends string
  ? string
  : T extends readonly (infer Item)[]
    ? PartialJsonValue<Item>[]
    : T extends object
      ? { [Key in keyof T]?: PartialJsonValue<T[Key]> | undefined }
      : T;

/**
 * `value` is what can be read so far. `state` is
 * - `"empty"` before the first bracket,
 * - `"partial"` while more has to come,
 * - `"complete"` after the last bracket,
 * - `"invalid"` when it isn't JSON from some place on. The value is what stood before that place.
 */
export type PartialJson<T> = {
  /**
   * The paths of all values that have fully arrived: `title`, `steps[0].text`, `["a key"].b`, and `""`
   * for the whole. A string that is still open is in `value`, and not in here.
   */
  complete: ReadonlySet<string>;
} & (
  | { state: "empty"; value: undefined }
  | { state: "partial" | "invalid"; value: PartialJsonValue<T> }
  | { state: "complete"; value: T }
);

/** An object or a list that is still open. */
interface Level {
  into: Record<string, unknown> | unknown[];
  path: string;
  /** Where the next value goes. */
  key: string | number;
}

/** Deeper than any answer. Whoever draws the value often does it by recursion, which has an end too. */
const maxDepth = 200;

const space = /[ \t\n\r]*/y;
/** A string without its end, as far as it is right. The class is all but quotes, backslashes and control characters. */
const string = /"[ !#-[\]-\uffff]*(?:\\(?:["\\/bfnrt]|u[\da-fA-F]{4})[ !#-[\]-\uffff]*)*/y;
/** What a string may end in for now: nothing, or the start of an escape. */
const halfEscape = /^(?:\\(?:u[\da-fA-F]{0,3})?)?$/;
const word = /[\w+.-]+/y;
const number = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
const halfNumber = /^-?(?:(?:0|[1-9]\d*)(?:\.\d*)?(?:[eE][+-]?\d*)?)?$/;
const literals = ["true", "false", "null"];
const name = /^[\p{ID_Start}$_][\p{ID_Continue}$]*$/u;

/** A line that opens a code fence, and the bracket below it. A string can't hold a line break, so none is inside the JSON. */
const fenced = /^[ \t]*(?:`{3,}|~{3,})[^\n]*\n\s*(?=[[{])/m;

/** What a sticky pattern finds at a place. */
function matchAt(pattern: RegExp, text: string, at: number): string {
  pattern.lastIndex = at;
  return pattern.exec(text)?.[0] ?? "";
}

function pathOf({ path, key }: Level): string {
  if (typeof key === "number") return `${path}[${key}]`;
  if (!name.test(key)) return `${path}[${JSON.stringify(key)}]`;
  return path ? `${path}.${key}` : key;
}

/** Reads the object or list that starts at `start`. */
function read(text: string, start: number) {
  const complete = new Set<string>();
  const open: Level[] = [];
  let root: unknown;
  let at = start;
  /** What may come next. `first` and `firstKey` are a value and a key in whose place it can end, too. */
  let next: "value" | "first" | "key" | "firstKey" | "colon" | "after" = "value";

  const result = (state: "partial" | "complete" | "invalid") => ({ value: root, complete, state });

  /** Puts a value in its place, and gives its path. */
  const put = (value: unknown): string => {
    const level = open.at(-1);
    if (!level) {
      root = value;
      return "";
    }
    const { into, key } = level;
    const path = pathOf(level);
    if (Object.hasOwn(into, key)) {
      // The same key again. The last one wins, and what is known of the first no longer holds.
      for (const each of complete) {
        if (each === path || each.startsWith(`${path}.`) || each.startsWith(`${path}[`)) {
          complete.delete(each);
        }
      }
    }
    if (key === "__proto__") {
      // Set in the usual way, it would become the object's prototype.
      Object.defineProperty(into, key, {
        value,
        configurable: true,
        enumerable: true,
        writable: true,
      });
    } else {
      (into as Record<string | number, unknown>)[key] = value;
    }
    next = "after";
    return path;
  };

  while (true) {
    at += matchAt(space, text, at).length;
    const char = text[at];
    if (char === undefined) return result("partial");
    const level = open.at(-1);
    const isList = Array.isArray(level?.into);

    if (char === (isList ? "]" : "}") && next !== "value" && next !== "key" && next !== "colon") {
      open.pop();
      complete.add(level?.path ?? "");
      if (open.length === 0) return result("complete");
      next = "after";
      at++;
    } else if (next === "after") {
      if (char !== "," || !level) return result("invalid");
      if (typeof level.key === "number") level.key++;
      next = isList ? "value" : "key";
      at++;
    } else if (next === "colon") {
      if (char !== ":") return result("invalid");
      next = "value";
      at++;
    } else if (char === '"') {
      const found = matchAt(string, text, at);
      at += found.length;
      const isKey = next === "key" || next === "firstKey";
      const isWhole = text[at] === '"';
      let words: string = JSON.parse(`${found}"`);
      if (!isWhole) {
        // The other half of an emoji may come yet.
        words = words.replace(/[\ud800-\udbff]$/, "");
        if (!isKey) put(words);
        return result(halfEscape.test(text.slice(at, at + 6)) ? "partial" : "invalid");
      }
      at++;
      if (isKey && level) {
        level.key = words;
        next = "colon";
      } else {
        complete.add(put(words));
      }
    } else if (next === "key" || next === "firstKey") {
      return result("invalid");
    } else if (char === "{" || char === "[") {
      if (open.length === maxDepth) return result("invalid");
      const into = char === "[" ? [] : {};
      open.push({ into, path: put(into), key: char === "[" ? 0 : "" });
      next = char === "[" ? "first" : "firstKey";
      at++;
    } else {
      const found = matchAt(word, text, at);
      at += found.length;
      const isLast = at === text.length;
      if (literals.includes(found) || (!isLast && number.test(found))) {
        complete.add(put(JSON.parse(found)));
      } else {
        const isHalf = halfNumber.test(found) || literals.some((each) => each.startsWith(found));
        // Without a letter found, some other sign stands here.
        return result(found && isLast && isHalf ? "partial" : "invalid");
      }
    }
  }
}

/**
 * Reads JSON that is still arriving, as from a language model: the input of a tool, or an answer that
 * fills a card or a form. Call it with the whole text so far each time some more has come.
 *
 * Strings, lists and objects that are still open are given as far as they go. A key without a value,
 * a number whose last digit isn't known and half an escape are left out. Words and a code fence around
 * the JSON are skipped. It never throws, and it gives a value that is `complete` exactly as
 * `JSON.parse` does.
 *
 * It reads objects and lists. It doesn't check that they are a `T`: do that when the state is
 * `"complete"`, before you act on the value.
 *
 * ```ts
 * const { value, complete, state } = parsePartialJson<Recipe>(text);
 * value?.title; // "Leek and pot"
 * complete.has("title"); // false: more of it may come
 * ```
 */
export function parsePartialJson<T = unknown>(text: string): PartialJson<T> {
  const fence = fenced.exec(text);
  const first = fence ? fence.index + fence[0].length : text.search(/[[{]/);
  const isAlone = fence !== null || /^[\s\ufeff]*$/.test(text.slice(0, Math.max(first, 0)));
  let start = first;
  while (start >= 0) {
    const result = read(text, start);
    const isJson = result.state !== "invalid" || result.complete.size > 0;
    if (isJson || isAlone) return result as PartialJson<T>;
    // A bracket among the words in front of it, as in "[see below]".
    const after = text.slice(start + 1).search(/[[{]/);
    start = after < 0 ? -1 : start + 1 + after;
  }
  return { value: undefined, complete: new Set(), state: "empty" };
}
