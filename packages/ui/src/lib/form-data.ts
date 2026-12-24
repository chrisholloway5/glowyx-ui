/**
 * The step between a form and a schema, in both directions. It needs no browser: use it in a server
 * action, a route handler, a worker or a client component.
 * Kept free of "use client" so any module can import it.
 */

/** What `readFormData` makes of one field, one list or one group. */
export type FormDataValue = string | number | boolean | File | FormDataObject | FormDataValues;

/** A list. An empty number in a row of its own is `undefined`, so that the others keep their places. */
type FormDataValues = (FormDataValue | undefined)[];

export interface FormDataObject {
  [name: string]: FormDataValue | undefined;
}

/**
 * Names of fields, as the form writes them. For the rows of a list leave the number out:
 * `"guests[].age"`.
 */
export interface FormDataOptions {
  /** These are a list even when one value or none was sent. */
  arrays?: readonly string[] | undefined;
  /**
   * These become numbers. An empty one is left out, and a text that is no number stays a text, so
   * that the schema says what is wrong.
   */
  numbers?: readonly string[] | undefined;
  /** These are true when ticked, and false instead of missing when not. */
  booleans?: readonly string[] | undefined;
}

/** What a schema library complains about, in the form of the Standard Schema convention. */
export interface FormIssue {
  readonly message: string;
  readonly path?: readonly (PropertyKey | { readonly key: PropertyKey })[] | undefined;
}

/** A field that was sent, a list or a group. */
interface Node {
  kind: "field" | "list" | "group";
  /** Of a field: its name as it was sent, and all its values. */
  name: string;
  values: (string | File)[];
  children: Map<string | number, Node>;
}

const nodeOf = (kind: Node["kind"], name = ""): Node => ({
  kind,
  name,
  values: [],
  children: new Map(),
});

// Writing to these could reach what all objects share.
const unsafe = new Set(["__proto__", "constructor", "prototype"]);

// Nobody nests a form this deep, and a crafted name could go on until the stack is full.
const deepest = 32;

/**
 * "guests[0].email" as ["guests", 0, "email"]. A last `[]`, which some write for a list, is `list`.
 * A name that isn't written like that stays whole.
 */
function parseName(name: string): { path: (string | number)[]; list: boolean } {
  const path: (string | number)[] = [];
  const part = /(?:^|\.)([^.[\]]+)|\[(\d{1,15})\]|\[([^[\]]+)\]|\[\]$/y;
  let list = false;
  while (part.lastIndex < name.length) {
    const found = part.exec(name);
    const [, key, index, inBrackets] = found ?? [];
    if (!found || path.length === deepest || (path.length === 0 && key === undefined)) {
      return { path: [name], list: false };
    }
    if (index !== undefined) path.push(Number(index));
    else if (key !== undefined || inBrackets !== undefined) path.push(key ?? inBrackets ?? "");
    else list = true;
  }
  return path.length > 0 ? { path, list } : { path: [name], list: false };
}

/** Where two names can't both be kept, such as "city" and "city.name", the first one is. */
function readTree(data: FormData | URLSearchParams, lists = new Set<Node>()): Node {
  const root = nodeOf("group");
  // An array, because FormData is iterable only where TypeScript knows "DOM.Iterable".
  const sent: [string, string | File][] = [];
  data.forEach((value: string | File, name: string) => {
    sent.push([name, value]);
  });
  for (const [name, value] of sent) {
    const { path, list } = parseName(name);
    if (path.some((key) => unsafe.has(String(key)))) continue;
    let node: Node | undefined = root;
    for (const [i, key] of path.entries()) {
      if (node.kind !== (typeof key === "number" ? "list" : "group")) {
        node = undefined;
        break;
      }
      const next = path[i + 1];
      const kind = next === undefined ? "field" : typeof next === "number" ? "list" : "group";
      const child: Node = node.children.get(key) ?? nodeOf(kind, name);
      node.children.set(key, child);
      node = child;
    }
    if (node?.kind !== "field") continue;
    node.values.push(value);
    if (list) lists.add(node);
  }
  return root;
}

/** The rows of a list by their numbers, so that the gap of a removed one is closed. */
const rowsOf = (list: Node) =>
  [...list.children]
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([index, row]) => ({ index, row }));

/** A name without the numbers of its rows: "guests[0].age" and "guests[].age" are the same field. */
const patternOf = (name: string) => name.replace(/\[\d+\]/g, "[]").replace(/\[\]$/, "");

const decimal = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
const unticked = new Set(["", "false", "off", "0"]);

/** An input for files that nobody used sends a file without a name and without content. */
const isNoFile = (value: string | File) =>
  typeof value !== "string" && value.size === 0 && value.name === "";

/** Puts `value` where `path` leads and nothing was sent, in every row of the lists on the way. */
function fillIn(target: FormDataValue | undefined, path: string[], value: () => FormDataValue) {
  const [key, ...rest] = path;
  if (key === undefined || typeof target !== "object") return;
  if (key === "[]") {
    if (Array.isArray(target)) for (const row of target) fillIn(row, rest, value);
    return;
  }
  if (Array.isArray(target) || (typeof File !== "undefined" && target instanceof File)) return;
  const group = target as FormDataObject;
  if (!Object.hasOwn(group, key)) {
    // A list without rows has nothing to fill in.
    if (rest[0] === "[]" || unsafe.has(key)) return;
    group[key] = rest.length > 0 ? {} : value();
  }
  fillIn(group[key], rest, value);
}

/**
 * A sent form as a plain object, for a schema or a database: "guests[0].email" becomes
 * `{ guests: [{ email }] }`, and a name that was sent twice becomes a list.
 *
 * Only what `numbers` and `booleans` name is converted, because guessing turns the postcode 01234
 * into 1234. An empty text stays an empty text. A file input that nobody used is left out. The gap
 * that a removed row leaves in a list is closed.
 */
export function readFormData(
  data: FormData | URLSearchParams,
  { arrays = [], numbers = [], booleans = [] }: FormDataOptions = {},
): FormDataObject {
  const isArray = new Set(arrays.map(patternOf));
  const isNumber = new Set(numbers.map(patternOf));
  const isBoolean = new Set(booleans.map(patternOf));
  const lists = new Set<Node>();

  const read = (node: Node): FormDataValue | undefined => {
    if (node.kind === "list") return rowsOf(node).map(({ row }) => read(row));
    if (node.kind === "group") return groupOf(node);
    const pattern = patternOf(node.name);
    if (isBoolean.has(pattern)) return node.values.some((value) => !unticked.has(String(value)));
    let values: FormDataValues = node.values.filter((value) => !isNoFile(value));
    if (isNumber.has(pattern)) {
      values = values
        .map((value) => (typeof value === "string" ? value.trim() : value))
        .filter((value) => value !== "")
        .map((value) => (typeof value === "string" && decimal.test(value) ? Number(value) : value));
    }
    return isArray.has(pattern) || lists.has(node) || node.values.length > 1 ? values : values[0];
  };
  const groupOf = (node: Node) => {
    const group: FormDataObject = {};
    for (const [key, child] of node.children) {
      const value = read(child);
      if (value !== undefined) group[key] = value;
    }
    return group;
  };

  const result = groupOf(readTree(data, lists));
  const steps = (name: string) => name.match(/\[\]|[^.[\]]+/g) ?? [];
  for (const name of isArray) fillIn(result, steps(name), () => []);
  for (const name of isBoolean) fillIn(result, steps(name), () => false);
  return result;
}

/** The name of a field in a list or a group: `fieldName(["guests", 0, "email"])` is "guests[0].email". */
export function fieldName(path: readonly (string | number)[]): string {
  return path.reduce<string>((name, key, i) => {
    if (typeof key === "number") return `${name}[${key}]`;
    if (i === 0) return key;
    return key.includes(".") ? `${name}[${key}]` : `${name}.${key}`;
  }, "");
}

/**
 * A schema's issues as `errors` for `Form`, by the name of the field, and as `rest` for what
 * belongs to no field. The first issue of a field counts.
 *
 * Pass the same `data` as to `readFormData`. Then a row is found by the number it was sent with, also
 * after another was removed, and an issue inside a value, such as the second of three tags, goes to
 * the field that sent it. A field that sent nothing, such as an unticked box, gets the name its path
 * makes. With `fields`, the names of all fields of the form, an issue about anything else goes into
 * `rest`; without, it would wait in `errors` for a field that isn't there.
 */
export function errorsFromIssues(
  issues: readonly FormIssue[],
  {
    data,
    fields,
  }: {
    data?: FormData | URLSearchParams | undefined;
    fields?: readonly string[] | undefined;
  } = {},
): { errors: Record<string, string>; rest: string[] } {
  const root = data && readTree(data);
  const known = fields && new Set(fields.map(patternOf));
  const errors = new Map<string, string>();
  const rest: string[] = [];

  /** The field that a path leads to or into: the last one on the way. */
  const nameOf = (path: (string | number)[]): string | undefined => {
    const written: (string | number)[] = [];
    let node = root;
    let nearest: string | undefined;
    for (const key of path) {
      if (node?.kind === "list") {
        const at = rowsOf(node)[Number(key)];
        written.push(at?.index ?? key);
        node = at?.row;
      } else {
        written.push(key);
        node = node?.children.get(String(key));
      }
      const name = fieldName(written);
      if (node?.kind === "field") nearest = node.name;
      else if (known?.has(patternOf(name))) nearest = name;
    }
    return nearest ?? (known ? undefined : fieldName(written));
  };

  for (const { message, path = [] } of issues) {
    const keys = path.map((step) => {
      const key = typeof step === "object" ? step.key : step;
      return typeof key === "symbol" ? String(key.description) : key;
    });
    const name = keys.length > 0 ? nameOf(keys) : undefined;
    if (name === undefined) rest.push(message);
    else if (!errors.has(name)) errors.set(name, message);
  }
  return { errors: Object.fromEntries(errors), rest };
}
