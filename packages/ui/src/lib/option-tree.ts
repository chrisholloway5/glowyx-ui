import { findText } from "./find-text.js";
import { flattenTree, type TreeRow } from "./tree-data.js";

/** An option that may hold further options: a country with its cities, a right with its parts. */
export interface OptionNode<V = string> {
  /** What is chosen. No other option of the tree has it. Objects count as equal only if they are the same one. */
  value: V;
  label: string;
  children?: readonly OptionNode<V>[] | undefined;
  /** Can't be ticked, and neither can anything below it. */
  disabled?: boolean | undefined;
  /** Says that there are children although none are here yet, for those that load on opening. */
  hasChildren?: boolean | undefined;
}

/** An option in the flat list of what is open. */
export interface OptionRow<V = string> extends Omit<TreeRow<OptionNode<V>>, "id" | "parent"> {
  value: V;
  /** The value of its parent, `null` at the top. */
  parent: V | null;
}

export interface FlattenOptionsOptions<V = string> {
  /** The values of the open options, or `true` for all. */
  expanded: readonly V[] | ReadonlySet<V> | true;
  /** Leaves out every option that isn't in it, as a search does. Default: all are shown. */
  visible?: ReadonlySet<V> | undefined;
}

/** Whether a box is ticked, as `aria-checked` takes it. */
export type CheckState = boolean | "mixed";

export interface OptionMatch<V = string> {
  node: OptionNode<V>;
  /** The options from the top down to this one, itself last. */
  path: readonly OptionNode<V>[];
}

export interface OptionSearch<V = string> {
  /** What was found, in the order of the tree. */
  matches: OptionMatch<V>[];
  /** What to show: the matches, all above them and all below them. */
  visible: Set<V>;
  /** What has to be open for every match to be seen. */
  expanded: Set<V>;
}

const hasChildren = (node: OptionNode<unknown>) => (node.children?.length ?? 0) > 0;

interface Visitor<V> {
  /** `path` is the way to the node, itself last. It changes afterwards: copy what you keep. */
  enter: (node: OptionNode<V>, path: readonly OptionNode<V>[]) => void;
  leave?: (() => void) | undefined;
}

/**
 * Goes through every option, a parent before its children. It doesn't call itself, or a chain of some
 * thousand levels would overflow the stack, and it steps over an option that is below itself.
 */
function visit<V>(tree: readonly OptionNode<V>[], { enter, leave }: Visitor<V>): void {
  const path: OptionNode<V>[] = [];
  const onPath = new Set<OptionNode<V>>();
  const lists = [{ nodes: tree, next: 0 }];
  for (let list = lists.at(-1); list; list = lists.at(-1)) {
    const node = list.nodes[list.next];
    if (!node) {
      lists.pop();
      const parent = path.pop();
      if (parent) {
        onPath.delete(parent);
        leave?.();
      }
      continue;
    }
    list.next += 1;
    if (onPath.has(node)) continue;
    path.push(node);
    onPath.add(node);
    enter(node, path);
    lists.push({ nodes: node.children ?? [], next: 0 });
  }
}

/** Calls `each` with every option at the end of a branch, and whether it or one above it is disabled. */
function visitLeaves<V>(
  tree: readonly OptionNode<V>[],
  each: (leaf: OptionNode<V>, disabled: boolean) => void,
): void {
  // How many of the options on the way are disabled.
  const counts = [0];
  visit(tree, {
    enter(node) {
      const count = (counts.at(-1) as number) + (node.disabled ? 1 : 0);
      counts.push(count);
      if (!hasChildren(node)) each(node, count > 0);
    },
    leave: () => void counts.pop(),
  });
}

/** A text for each value that `flattenTree` can tell apart, and that reads well in its warning. */
function namer<V>() {
  const names = new Map<V, string>();
  return (value: V) => {
    if (typeof value === "string") return value;
    let name = names.get(value);
    if (name === undefined) {
      name =
        typeof value === "object" ? `object ${names.size}` : `${typeof value} ${String(value)}`;
      names.set(value, name);
    }
    return name;
  };
}

/**
 * The open part of a tree of options as a flat list, top to bottom, each with its level and its place
 * among its siblings. With the `visible` of a search, only what was found and the way to it.
 */
export function flattenOptions<V>(
  tree: readonly OptionNode<V>[],
  { expanded, visible }: FlattenOptionsOptions<V>,
): OptionRow<V>[] {
  const nameOf = namer<V>();
  const seen = (nodes: readonly OptionNode<V>[]) =>
    visible ? nodes.filter((node) => visible.has(node.value)) : nodes;
  const values = new Map<string, V>();
  return flattenTree(seen(tree), {
    expanded: expanded === true ? true : new Set([...expanded].map(nameOf)),
    getId: (node) => nameOf(node.value),
    getChildren: (node) => node.children && seen(node.children),
  }).map(({ id, parent, ...row }) => {
    values.set(id, row.node.value);
    return {
      ...row,
      value: row.node.value,
      parent: parent === null ? null : (values.get(parent) as V),
    };
  });
}

/** The options from the top down to the one with this value, itself last. `null` when it isn't there. */
export function findPath<V>(tree: readonly OptionNode<V>[], value: V): OptionNode<V>[] | null {
  let found: OptionNode<V>[] | null = null;
  visit(tree, {
    enter(node, path) {
      if (!found && Object.is(node.value, value)) found = [...path];
    },
  });
  return found;
}

/**
 * The options at the ends of all branches below one, or itself when nothing is below it. One whose
 * children haven't loaded yet counts as an end.
 */
export function leavesOf<V>(node: OptionNode<V>): OptionNode<V>[] {
  const leaves: OptionNode<V>[] = [];
  visitLeaves([node], (leaf) => leaves.push(leaf));
  return leaves;
}

/**
 * Whether the box of an option is ticked. `checked` holds leaves only, as `checkedLeaves` makes it.
 * A parent is ticked when all leaves below it are that people can tick; a disabled one that isn't
 * ticked doesn't leave it `"mixed"` for ever.
 */
export function checkState<V>(node: OptionNode<V>, checked: ReadonlySet<V>): CheckState {
  let ticked = 0;
  let all = 0;
  let enabledTicked = 0;
  let enabled = 0;
  visitLeaves([node], ({ value }, disabled) => {
    const isTicked = checked.has(value);
    all += 1;
    if (isTicked) ticked += 1;
    if (disabled) return;
    enabled += 1;
    if (isTicked) enabledTicked += 1;
  });
  if (ticked === 0) return false;
  return ticked === all || (enabled > 0 && enabledTicked === enabled) ? true : "mixed";
}

/**
 * What is ticked after a press on the box of an option. A parent ticks every leaf below it, or takes
 * all of them back when all were ticked. A disabled leaf keeps its state, and a value that isn't in
 * the tree stays. The same set comes back when nothing changes: the option is disabled, or not there.
 */
export function toggleNode<V>(
  tree: readonly OptionNode<V>[],
  checked: ReadonlySet<V>,
  value: V,
): ReadonlySet<V> {
  const path = findPath(tree, value);
  const node = path?.at(-1);
  if (!path || !node || path.some(({ disabled }) => disabled)) return checked;
  const leaves: V[] = [];
  visitLeaves([node], (leaf, disabled) => {
    if (!disabled) leaves.push(leaf.value);
  });
  if (leaves.length === 0) return checked;
  const next = new Set(checked);
  const untick = leaves.every((leaf) => checked.has(leaf));
  for (const leaf of leaves) {
    if (untick) next.delete(leaf);
    else next.add(leaf);
  }
  return next;
}

/**
 * The set of ticked leaves for values that may name parents too, such as what a server has stored. A
 * parent stands for every leaf below it. A value that isn't in the tree is kept, since its place may
 * load later: call this again with the new tree once it has.
 */
export function checkedLeaves<V>(tree: readonly OptionNode<V>[], values: Iterable<V>): Set<V> {
  const checked = new Set(values);
  if (checked.size === 0) return checked;
  const parents = new Set<V>();
  // How many of the options on the way were named.
  const counts = [0];
  visit(tree, {
    enter(node) {
      const isNamed = checked.has(node.value) && !parents.has(node.value);
      if (isNamed && hasChildren(node)) {
        parents.add(node.value);
        checked.delete(node.value);
      }
      const count = (counts.at(-1) as number) + (parents.has(node.value) ? 1 : 0);
      counts.push(count);
      if (count > 0 && !hasChildren(node)) checked.add(node.value);
    },
    leave: () => void counts.pop(),
  });
  return checked;
}

/**
 * What to hand out for a set of ticked leaves: `"leaves"` as they are, `"top"` the highest options
 * below which all is ticked, `"all"` those and everything below them. A parent is in it only when
 * every leaf below it is ticked, disabled ones too, so that `checkedLeaves` gives the same set again.
 * In the order of the tree; values that aren't in it come last.
 */
export function checkedValues<V>(
  tree: readonly OptionNode<V>[],
  checked: ReadonlySet<V>,
  returns: "leaves" | "top" | "all" = "leaves",
): V[] {
  if (checked.size === 0) return [];
  interface Entry {
    value: V;
    parent: Entry | null;
    isLeaf: boolean;
    /** Every leaf below it is ticked. */
    whole: boolean;
  }
  const entries: Entry[] = [];
  const way: Entry[] = [];
  visit(tree, {
    enter(node) {
      const isLeaf = !hasChildren(node);
      const entry: Entry = {
        value: node.value,
        parent: way.at(-1) ?? null,
        isLeaf,
        whole: !isLeaf || checked.has(node.value),
      };
      entries.push(entry);
      way.push(entry);
    },
    leave() {
      const entry = way.pop();
      if (entry?.parent && !entry.whole) entry.parent.whole = false;
    },
  });
  const known = new Set<V>();
  const values = new Set<V>();
  for (const { value, parent, isLeaf, whole } of entries) {
    if (isLeaf) known.add(value);
    if (!whole) continue;
    if (returns === "all" || (returns === "top" ? !parent?.whole : isLeaf)) values.add(value);
  }
  for (const value of checked) if (!known.has(value)) values.add(value);
  return [...values];
}

/**
 * Looks through the labels, in any case and with accents or without. Each word of the query has to
 * be in the option or in one above it, and one of them in the option itself: "france paris" finds
 * Paris in France. An empty query finds nothing and leaves everything visible.
 *
 * `visible` and `expanded` go to `flattenOptions`, whose rows still hold the whole options. So a box
 * tells the truth about what the search has hidden below it.
 */
export function searchTree<V>(
  tree: readonly OptionNode<V>[],
  query: string,
  /** The language of the labels, such as `"tr"`. Default: none in particular. */
  locale?: string | undefined,
): OptionSearch<V> {
  const words = [...new Set(query.split(/\s+/).filter(Boolean))];
  const search: OptionSearch<V> = { matches: [], visible: new Set(), expanded: new Set() };
  // For each option on the way: which words were found so far, and whether one of them matched.
  const way: { found: readonly boolean[]; within: boolean }[] = [];
  visit(tree, {
    enter(node, path) {
      const above = way.at(-1);
      const own = words.map((word) => findText(node.label, word, { locale, limit: 1 }).length > 0);
      const found = own.map((is, i) => is || above?.found[i] === true);
      const isMatch = own.some(Boolean) && found.every(Boolean);
      const within = isMatch || above?.within === true || words.length === 0;
      way.push({ found, within });
      if (within) search.visible.add(node.value);
      if (!isMatch) return;
      search.matches.push({ node, path: [...path] });
      for (const { value } of path.slice(0, -1)) {
        search.visible.add(value);
        search.expanded.add(value);
      }
    },
    leave: () => void way.pop(),
  });
  return search;
}
