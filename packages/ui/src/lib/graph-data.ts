/** A thing that links join: a person, a stage, a place. Only the id is needed. */
export interface GraphNode {
  /** What links call it. Two nodes never share one. */
  id: string;
  /** What people read. Without it, the id. */
  name?: string | undefined;
  /** What it belongs to: a team, a side, a layer. */
  group?: string | undefined;
  /** An amount of its own, for charts that size nodes by it. */
  value?: number | null | undefined;
  /** Any CSS colour. */
  color?: string | undefined;
}

/** A connection between two nodes, by their ids. */
export interface GraphLink {
  source: string;
  target: string;
  /** How much goes along it. */
  value?: number | null | undefined;
  label?: string | undefined;
}

/** A node as charts use it. Its number, which links and layouts call it by, is its place in `nodes`. */
export interface LinkedNode {
  readonly id: string;
  /** The name to show, never empty unless the id is. */
  readonly name: string;
  readonly group: string | null;
  /** Its own amount, as given: null when it isn't a finite number. */
  readonly value: number | null;
  readonly color: string | undefined;
  /** Its place in the caller's list, or null when only a link names it. */
  readonly row: number | null;
  /** The places in `links` of those that leave it, in order. A link to itself is in both lists. */
  readonly outgoing: readonly number[];
  readonly incoming: readonly number[];
  /** What leaves it and what arrives, summed over those links. */
  readonly totalOut: number;
  readonly totalIn: number;
}

/** A link to draw: its value is always a finite number above 0. */
export interface DrawnLink {
  /** The places of its two ends in `nodes`. */
  readonly source: number;
  readonly target: number;
  readonly value: number;
  readonly label: string | undefined;
  /** Its places in the caller's list: more than one when double links were merged. */
  readonly rows: readonly number[];
}

/** Something in the data that a chart can't show as given, for its table and its tooltip to say. */
export type GraphProblem =
  /** Its value is missing, zero or negative, so it is in no list of links. `row` is its place among the caller's. */
  | {
      readonly kind: "undrawn-link";
      readonly row: number;
      readonly source: number;
      readonly target: number;
      readonly value: number | null;
    }
  /** Nodes were given, but not this one: it is named after its id. `row` is the first link that names it. */
  | { readonly kind: "unknown-node"; readonly row: number; readonly node: number }
  /** A second node with the id of an earlier one, which counts. `row` is its place among the caller's. */
  | { readonly kind: "repeated-node"; readonly row: number; readonly node: number };

export interface Graph {
  readonly nodes: readonly LinkedNode[];
  readonly links: readonly DrawnLink[];
  readonly problems: readonly GraphProblem[];
}

export interface GraphOptions {
  /** Sums links between the same two nodes into one, at the place of the first. Default false. */
  merge?: boolean | undefined;
  /**
   * Whether there and back are two different links. Only merging asks: with false it also joins b to a with a to b,
   * in the direction that came first. Default true.
   */
  directed?: boolean | undefined;
  /**
   * What a link without a value counts as. Charts of plain connections pass 1. Without it, such a link isn't drawn,
   * since an amount nobody gave can't be shown.
   */
  missingValue?: number | undefined;
}

const finite = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

/** A sum that stays finite, whatever its parts. */
const add = (a: number, b: number) => Math.min(Number.MAX_VALUE, a + b);

type Draft<T> = { -readonly [K in keyof T]: T[K] extends readonly number[] ? number[] : T[K] };

/**
 * Nodes and links, checked once: every link knows its ends by number, every node its links. Without
 * `nodes`, or with none in it, they come from the links, in order of appearance. The caller's objects
 * are only read, so they may be frozen or live in state.
 */
export function graph(
  nodes: readonly GraphNode[] | null | undefined,
  links: readonly GraphLink[],
  { merge = false, directed = true, missingValue }: GraphOptions = {},
): Graph {
  const made: Draft<LinkedNode>[] = [];
  const drawn: Draft<DrawnLink>[] = [];
  const problems: GraphProblem[] = [];
  // A Map, not an object: an id may be "constructor" or "__proto__".
  const numbers = new Map<string, number>();

  const addNode = (node: GraphNode, row: number | null): number => {
    const number = made.length;
    numbers.set(node.id, number);
    made.push({
      id: node.id,
      name: node.name || node.id,
      group: node.group ?? null,
      value: finite(node.value),
      color: node.color,
      row,
      outgoing: [],
      incoming: [],
      totalOut: 0,
      totalIn: 0,
    });
    return number;
  };

  nodes?.forEach((node, row) => {
    const known = numbers.get(node.id);
    if (known === undefined) addNode(node, row);
    else problems.push({ kind: "repeated-node", row, node: known });
  });
  const given = made.length > 0;

  const endOf = (id: string, row: number): number => {
    const known = numbers.get(id);
    if (known !== undefined) return known;
    const node = addNode({ id }, null);
    if (given) problems.push({ kind: "unknown-node", row, node });
    return node;
  };

  const merged = new Map<string, Draft<DrawnLink>>();
  links.forEach((link, row) => {
    const source = endOf(link.source, row);
    const target = endOf(link.target, row);
    const value = finite(link.value) ?? finite(missingValue);
    if (value === null || value <= 0) {
      problems.push({ kind: "undrawn-link", row, source, target, value });
      return;
    }
    if (merge) {
      const back = !directed && source > target;
      const pair = back ? `${target} ${source}` : `${source} ${target}`;
      const first = merged.get(pair);
      if (first) {
        first.value = add(first.value, value);
        first.label ||= link.label;
        first.rows.push(row);
        return;
      }
      const only = { source, target, value, label: link.label, rows: [row] };
      merged.set(pair, only);
      drawn.push(only);
    } else {
      drawn.push({ source, target, value, label: link.label, rows: [row] });
    }
  });

  drawn.forEach(({ source, target, value }, number) => {
    const from = made[source] as Draft<LinkedNode>;
    const to = made[target] as Draft<LinkedNode>;
    from.outgoing.push(number);
    from.totalOut = add(from.totalOut, value);
    to.incoming.push(number);
    to.totalIn = add(to.totalIn, value);
  });

  return { nodes: made, links: drawn, problems };
}
