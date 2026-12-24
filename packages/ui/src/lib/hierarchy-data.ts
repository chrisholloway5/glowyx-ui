import type { LabelKey, NumericKey } from "./chart-utils.js";

/** A node of the data that people give a tree chart: a name, with a value or with children. */
export interface HierarchyNode {
  /** Names the node in a chart's props and events. Without one, its path of names is its id: "/Europe/France". */
  id?: string | undefined;
  name: string;
  /**
   * What it counts for. With children, their sum counts, and a larger value here leaves an unnamed rest. Missing,
   * negative and NaN count as 0.
   */
  value?: number | null | undefined;
  /** How much the value changed, for the charts that colour by it. */
  change?: number | null | undefined;
  /** Any CSS colour. */
  color?: string | undefined;
  children?: readonly HierarchyNode[] | undefined;
}

/** What `hierarchy` knows about one node. The records of a tree are linked with each other. */
export interface HierarchyRecord<T = HierarchyNode> {
  /** Its place in the list. The nodes below it are the `size - 1` records after it. */
  readonly index: number;
  /** No other record of the tree has it. */
  readonly id: string;
  readonly name: string;
  /** The sum of its children, or its own value if that is larger, or if it has none. Never below 0. */
  readonly value: number;
  /** Its value as given, for the table: null when it is missing or isn't a finite number, below 0 if it was. */
  readonly own: number | null;
  /** What its own value has beyond the sum of its children. */
  readonly rest: number;
  /** 0 at the root. */
  readonly depth: number;
  /** The steps down to the deepest node below it: 0 without children. */
  readonly height: number;
  /** How many nodes the branch has, this one included. */
  readonly size: number;
  readonly parent: HierarchyRecord<T> | null;
  readonly children: readonly HierarchyRecord<T>[];
  /** Whether a child was left out because the node stands inside it: the data goes round in a circle there. */
  readonly cut: boolean;
  /** The node as it was given. */
  readonly node: T;
}

/** What a mark of a layout stands for: one node, or several small ones of the same parent drawn as one. */
export type HierarchyMark<T = HierarchyNode> = {
  /** No other mark of the layout has it. */
  id: string;
  /** Of the node, or of the merged ones together. */
  value: number;
  /** Steps below the node that was laid out, which is at level 0. */
  level: number;
  /** The record it is a part of, of merged ones too: null at the root of the data. */
  parent: HierarchyRecord<T> | null;
  /** Whether its children have marks too. One that is shut although its node has children may hold more than is shown. */
  open: boolean;
} & (
  | { node: HierarchyRecord<T>; merged: null }
  | { node: null; merged: readonly HierarchyRecord<T>[] }
);

export interface HierarchyOptions {
  /** "value" puts the largest child first and leaves equal ones as they come; "none" keeps the order given. Default "value". */
  sort?: "value" | "none" | undefined;
}

type Draft<T> = {
  -readonly [K in keyof HierarchyRecord<T>]: K extends "parent"
    ? Draft<T> | null
    : K extends "children"
      ? Draft<T>[]
      : HierarchyRecord<T>[K];
};

const finite = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

/** A sum past the largest number would be Infinity, and every share of it NaN. */
const add = (a: number, b: number) => Math.min(Number.MAX_VALUE, a + b);

/** An id this long is shortened before a child's is made from it, or a tree of 10,000 levels fills the memory with them. */
const LONG_ID = 200;

function shortened(id: string): string {
  if (id.length <= LONG_ID) return id;
  let a = 0x811c9dc5;
  let b = 0x9e3779b9;
  for (let i = 0; i < id.length; i++) {
    const code = id.charCodeAt(i);
    a = Math.imul(a ^ code, 0x01000193);
    b = Math.imul(b ^ code, 0x85ebca6b) + 1;
  }
  return `~${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
}

/** The end of the ids that the layouts give to merged marks, which no id made here has: a path may be named "/rest". */
const MERGED = /\/\/rest\d*$/;

/** Gives every record its id. `walk` has parents before their children, in the order of the data. */
function nameRecords<T extends HierarchyNode>(walk: readonly Draft<T>[]): void {
  const taken = new Set<string>();
  const tries = new Map<string, number>();
  const take = (wanted: string): string => {
    let id = wanted;
    let count = tries.get(wanted) ?? 1;
    while (taken.has(id) || MERGED.test(id)) {
      count += 1;
      id = `${wanted}~${count}`;
    }
    tries.set(wanted, count);
    taken.add(id);
    return id;
  };
  // The given ones first, so that none made here is in the way of one that somebody chose.
  for (const record of walk) {
    const given = record.node.id && String(record.node.id);
    if (!given || taken.has(given)) continue;
    record.id = given;
    taken.add(given);
  }
  for (const record of walk) {
    // Here it has none because another node has the same.
    if (!record.id && record.node.id) record.id = take(String(record.node.id));
  }
  for (const record of walk) {
    if (record.id) continue;
    const { parent } = record;
    // The root's own id isn't part of the way: giving it one later leaves the others as they are.
    const above = parent?.parent ? shortened(parent.id) : "";
    record.id = take(parent ? `${above}/${record.name}` : "/");
  }
}

/**
 * A tree as a flat list, every branch summed: a node comes before its children, and a branch is one run of the list.
 * The first is the root. The data isn't changed. Built without recursion, so that a deep tree doesn't overflow the
 * stack.
 */
export function hierarchy<T extends HierarchyNode & { children?: readonly T[] | undefined }>(
  root: T,
  options?: HierarchyOptions,
): HierarchyRecord<T>[];
// A root whose children are of another type than itself, such as one with a value that is never missing.
export function hierarchy(root: HierarchyNode, options?: HierarchyOptions): HierarchyRecord[];
export function hierarchy<T extends HierarchyNode & { children?: readonly T[] | undefined }>(
  root: T,
  { sort = "value" }: HierarchyOptions = {},
): HierarchyRecord<T>[] {
  const walk: Draft<T>[] = [];
  const enter = (node: T, parent: Draft<T> | null): Draft<T> => {
    const record: Draft<T> = {
      index: 0,
      id: "",
      name: String(node.name ?? ""),
      value: 0,
      own: finite(node.value),
      rest: 0,
      depth: parent ? parent.depth + 1 : 0,
      height: 0,
      size: 1,
      parent,
      children: [],
      cut: false,
      node,
    };
    walk.push(record);
    return record;
  };

  const leave = (record: Draft<T>): void => {
    const own = Math.max(0, record.own ?? 0);
    let sum = 0;
    for (const child of record.children) {
      sum = add(sum, child.value);
      record.height = Math.max(record.height, child.height + 1);
      record.size += child.size;
    }
    if (record.children.length === 0) {
      record.value = own;
    } else if (own - sum > own * 1e-9) {
      record.value = own;
      record.rest = own - sum;
    } else {
      // Also where they differ by the noise of adding fractions: 0.1 + 0.2 isn't 0.3.
      record.value = sum;
    }
    if (sort === "value") record.children.sort((a, b) => b.value - a.value);
  };

  const top = enter(root, null);
  const around = new Set<T>([root]);
  const path = [{ record: top, next: 0 }];
  for (let last = path[0]; last; last = path[path.length - 1]) {
    const { record } = last;
    const given: readonly T[] = record.node.children ?? [];
    if (last.next >= given.length) {
      leave(record);
      around.delete(record.node);
      path.pop();
      continue;
    }
    const node = given[last.next];
    last.next += 1;
    if (!node) continue;
    if (around.has(node)) {
      record.cut = true;
      continue;
    }
    const child = enter(node, record);
    record.children.push(child);
    around.add(node);
    path.push({ record: child, next: 0 });
  }
  nameRecords(walk);

  const list: Draft<T>[] = [];
  const waiting = [top];
  for (let record = waiting.pop(); record; record = waiting.pop()) {
    record.index = list.length;
    list.push(record);
    for (let i = record.children.length - 1; i >= 0; i--) {
      waiting.push(record.children[i] as Draft<T>);
    }
  }
  return list;
}

/** The way from the root to a record, both included. */
export function pathOf<T>(record: HierarchyRecord<T>): HierarchyRecord<T>[] {
  const path: HierarchyRecord<T>[] = [];
  for (let at: HierarchyRecord<T> | null = record; at; at = at.parent) path.push(at);
  return path.reverse();
}

/** The keys of `T` whose values are text, `null` or `undefined`. */
type TextKey<T> = {
  [K in keyof T]-?: T[K] extends string | null | undefined ? K : never;
}[keyof T] &
  string;

/** The fields of a flat row that a node can keep under their own names: all but those that a node has itself. */
type OtherKey<T> = Exclude<keyof T & string, keyof HierarchyNode>;

/** The fields of a flat row that say where it stands in the tree and what it shows. */
export interface HierarchyKeys<T extends object, K extends OtherKey<T> = never> {
  id: LabelKey<T>;
  /** The field with the id of the row above. Empty, or null, at the top. */
  parent: LabelKey<T>;
  name: LabelKey<T>;
  value?: NumericKey<T> | undefined;
  change?: NumericKey<T> | undefined;
  color?: TextKey<T> | undefined;
  /** More fields that the nodes keep as they are, under their own names, such as the words that a chart shows beside one. */
  fields?: readonly K[] | undefined;
  /**
   * The name of a root to put around the rows at the top. Without it, a row that stands at the top alone is the root,
   * and several get one without a name.
   */
  root?: string | undefined;
}

/** A node made from a row, with the fields it was asked to keep. A root put around the rows has none of them. */
export type HierarchyRowNode<T extends object, K extends OtherKey<T> = never> = HierarchyNode &
  Partial<Pick<T, K>> & { children?: readonly HierarchyRowNode<T, K>[] | undefined };

interface Branch extends HierarchyNode {
  children?: Branch[] | undefined;
}

/**
 * Nests flat rows, as they come from a database, into the root that the tree charts take. The rows keep their order. A
 * row whose parent isn't among them stands below the root. Where rows go round in a circle, the link that closes it is
 * dropped. Of two rows with one id, the first gets the children.
 */
export function fromRows<T extends object, K extends OtherKey<T> = never>(
  rows: readonly T[],
  keys: HierarchyKeys<T, K>,
): HierarchyRowNode<T, K> {
  const read = (row: T, key: string | undefined): unknown =>
    key === undefined ? undefined : (row as Record<string, unknown>)[key];
  // The numbers 0 and 7 are ids too, but an empty text is none.
  const text = (value: unknown): string | null =>
    value === null || value === undefined || value === "" ? null : String(value);

  const places = new Map<string, number>();
  const nodes = rows.map((row, index): Branch => {
    const id = text(read(row, keys.id));
    if (id !== null && !places.has(id)) places.set(id, index);
    const value = finite(read(row, keys.value));
    const change = finite(read(row, keys.change));
    const color = text(read(row, keys.color));
    const more = keys.fields?.map((key) => [key, row[key]]) ?? [];
    return {
      ...Object.fromEntries(more),
      ...(id === null ? undefined : { id }),
      name: text(read(row, keys.name)) ?? "",
      ...(value === null ? undefined : { value }),
      ...(change === null ? undefined : { change }),
      ...(color === null ? undefined : { color }),
    };
  });

  const above = rows.map((row) => places.get(text(read(row, keys.parent)) ?? "") ?? -1);
  // The walk that a row was met on. A walk that meets itself has gone round.
  const met = new Int32Array(rows.length);
  for (let start = 0; start < rows.length; start++) {
    let at = start;
    while (at >= 0 && met[at] === 0) {
      met[at] = start + 1;
      const next = above[at] as number;
      if (next >= 0 && met[next] === start + 1) above[at] = -1;
      at = above[at] as number;
    }
  }

  const tops: number[] = [];
  above.forEach((parent, index) => {
    if (parent < 0) {
      tops.push(index);
      return;
    }
    const branch = nodes[parent] as Branch;
    branch.children ??= [];
    branch.children.push(nodes[index] as Branch);
  });

  if (keys.root === undefined) {
    // Beside a row that says it is at the top, one that lost its parent isn't a second root.
    const said = tops.filter((index) => text(read(rows[index] as T, keys.parent)) === null);
    const alone = said.length > 0 ? said : tops;
    if (alone.length === 1) {
      const root = nodes[alone[0] as number] as Branch;
      const lost = tops.filter((index) => index !== alone[0]);
      if (lost.length > 0) {
        root.children = [...(root.children ?? []), ...lost.map((index) => nodes[index] as Branch)];
      }
      return root as HierarchyRowNode<T, K>;
    }
  }
  const around: Branch = {
    name: keys.root ?? "",
    children: tops.map((index) => nodes[index] as Branch),
  };
  return around as HierarchyRowNode<T, K>;
}
