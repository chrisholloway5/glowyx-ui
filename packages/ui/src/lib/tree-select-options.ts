import {
  type CheckState,
  flattenOptions,
  type OptionNode,
  type OptionRow,
  searchTree,
} from "./option-tree.js";

/*
 * What Tree Select works out about its options once, and not again for each row: who is above whom,
 * what is ticked, what was loaded and what a search shows. Kept from the component, so that it can be
 * tested without one.
 */

/** A tree as a list, from the top to the bottom, also what is closed. */
export interface OptionIndex {
  rows: readonly OptionRow[];
  /** Can't be chosen: it is disabled, or something above it is. */
  off: ReadonlySet<string>;
  at: (value: string) => OptionRow | undefined;
  /** From the top down to the option, itself last. Empty for one that isn't there. */
  pathOf: (value: string) => OptionNode[];
}

export function indexOf(options: readonly OptionNode[]): OptionIndex {
  const rows = flattenOptions(options, { expanded: true });
  const places = new Map(rows.map((row) => [row.value, row]));
  const off = new Set<string>();
  for (const { value, parent, node } of rows) {
    if (node.disabled || (parent !== null && off.has(parent))) off.add(value);
  }
  return {
    rows,
    off,
    at: (value) => places.get(value),
    pathOf(value) {
      const path: OptionNode[] = [];
      for (let row = places.get(value); row; row = places.get(row.parent ?? "")) {
        path.unshift(row.node);
        if (row.parent === null) break;
      }
      return path;
    },
  };
}

/** What `checkState` says of one option, for all of them in one go. */
export function statesOf(
  { rows, off }: OptionIndex,
  leaves: ReadonlySet<string>,
): Map<string, CheckState> {
  const sums = new Map<string, { all: number; on: number; can: number; canOn: number }>();
  const states = new Map<string, CheckState>();
  // From the end, so that children come before their parent.
  for (const { value, parent } of [...rows].reverse()) {
    let sum = sums.get(value);
    if (!sum) {
      const on = leaves.has(value) ? 1 : 0;
      const can = off.has(value) ? 0 : 1;
      sum = { all: 1, on, can, canOn: on * can };
    }
    const { all, on, can, canOn } = sum;
    states.set(value, on > 0 && (on === all || (can > 0 && canOn === can) ? true : "mixed"));
    if (parent === null) continue;
    const above = sums.get(parent) ?? { all: 0, on: 0, can: 0, canOn: 0 };
    sums.set(parent, {
      ...{ all: above.all + all, on: above.on + on },
      ...{ can: above.can + can, canOn: above.canOn + canOn },
    });
  }
  return states;
}

/** The options with the children that were loaded for them. The same list while there are none. */
export function withLoaded(
  options: readonly OptionNode[],
  loaded: ReadonlyMap<string, readonly OptionNode[]>,
): readonly OptionNode[] {
  if (loaded.size === 0) return options;
  // A folder may lead back to one above it, and would go on for ever.
  const way = new Set<string>();
  const fill = (nodes: readonly OptionNode[]): readonly OptionNode[] => {
    let isSame = true;
    const next = nodes.map((node) => {
      const { value, children } = node;
      if (way.has(value)) return node;
      const own = children?.length ? children : loaded.get(value);
      if (!own) return node;
      way.add(value);
      const below = fill(own);
      way.delete(value);
      if (below === children) return node;
      isSame = false;
      return { ...node, children: below, hasChildren: below.length > 0 };
    });
    return isSame ? nodes : next;
  };
  return fill(options);
}

/** The values that are open at first. `1` opens the entries at the top. */
export function openTo(
  { rows }: OptionIndex,
  open: number | "all" | readonly string[],
): readonly string[] {
  if (typeof open === "object") return open;
  return rows
    .filter(({ node, level }) => node.children?.length && (open === "all" || level <= open))
    .map(({ value }) => value);
}

export interface OptionsFound {
  /** What was found itself. */
  matches: ReadonlySet<string>;
  /** With all above and all below it. */
  visible: ReadonlySet<string>;
  /** What leads to a match, and has to be open. */
  expanded: ReadonlySet<string>;
  /** How many there are, also beyond `most`. */
  count: number;
}

/** What `searchTree` finds, but for the first `most` matches only: "a" is in every other name. */
export function searchOptions(
  options: readonly OptionNode[],
  query: string,
  most: number,
): OptionsFound {
  const found = searchTree(options, query).matches;
  const matches = new Set<string>();
  const visible = new Set<string>();
  const expanded = new Set<string>();
  const below = new Set<string>();
  for (const { node, path } of found.slice(0, most)) {
    matches.add(node.value);
    for (const { value } of path) visible.add(value);
    for (const { value } of path.slice(0, -1)) expanded.add(value);
    const waiting = [node];
    for (let next = waiting.pop(); next; next = waiting.pop()) {
      if (below.has(next.value)) continue;
      below.add(next.value);
      visible.add(next.value);
      for (const child of [...(next.children ?? [])].reverse()) waiting.push(child);
    }
  }
  return { matches, visible, expanded, count: found.length };
}

/** What an option is called: in the tree, among those the page knew before, or else its value. */
export const nameOf = (value: string, index: OptionIndex, known: readonly OptionNode[]) =>
  (index.at(value)?.node ?? known.find((option) => option.value === value))?.label ?? value;
