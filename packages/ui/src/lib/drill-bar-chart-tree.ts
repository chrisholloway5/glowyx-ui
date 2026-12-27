import { type HierarchyNode, type HierarchyRecord, hierarchy } from "./hierarchy-data.js";

// The levels of a Drill-Down Bar Chart: branches summed with their losses, sorted, folded, and filled with what was
// loaded since. No state, no DOM.

/** A node as the chart draws it. Its `value` is only a weight above zero, or a branch of losses couldn't be opened. */
export interface DrillNode extends HierarchyNode {
  id: string;
  children?: readonly DrillNode[] | undefined;
  /** What its bar shows: null without any value. */
  sum: number | null;
  /** The node of the data, or for the bar of the smallest ones the node around them. */
  given: HierarchyNode;
  /** Whether it stands for the smallest ones together. */
  rest: boolean;
  /** Whether its children have to be loaded first. */
  waits: boolean;
}

export interface DrillOptions {
  sort: "value" | "none";
  /** Most bars of a level, the one for the others included. Null for all. */
  maxBars: number | null;
  otherLabel: string;
  /** What was loaded, by the id of the branch. */
  loaded: ReadonlyMap<string, readonly HierarchyNode[]>;
  /** Whether a node without `children` has some to load. */
  hasChildren?: ((node: HierarchyNode) => boolean) | undefined;
}

type Given = HierarchyNode & { given?: HierarchyNode; children?: readonly Given[] | undefined };

/** The data with what was loaded in its places. Loaded branches may hold others, whose ids are only known then. */
function filled(data: HierarchyNode, loaded: DrillOptions["loaded"]): HierarchyRecord<Given>[] {
  let records = hierarchy<Given>(data, { sort: "none" });
  const waiting = new Map(loaded);
  for (;;) {
    let found = false;
    const made = new Map<HierarchyRecord<Given>, Given>();
    // From the end: children come after their parents.
    for (let i = records.length - 1; i >= 0; i--) {
      const record = records[i] as HierarchyRecord<Given>;
      const { node, id } = record;
      const came = record.children.length === 0 ? waiting.get(id) : undefined;
      if (came) {
        waiting.delete(id);
        found = true;
      }
      made.set(record, {
        ...node,
        id,
        given: node.given ?? node,
        children:
          came ?? (node.children && record.children.map((child) => made.get(child) as Given)),
      });
    }
    if (!found) return records;
    records = hierarchy<Given>(made.get(records[0] as HierarchyRecord<Given>) as Given, {
      sort: "none",
    });
  }
}

/** The sum of those that have a value, null when none has. */
function sumOf(nodes: readonly DrillNode[]): number | null {
  let sum: number | null = null;
  for (const node of nodes) if (node.sum !== null) sum = (sum ?? 0) + node.sum;
  return sum;
}

const weight = ({ sum }: DrillNode) => Math.abs(sum ?? 0);

/** The records of all levels, as `useHierarchyView` takes them. */
export function drillTree(
  data: HierarchyNode,
  { sort, maxBars, otherLabel, loaded, hasChildren }: DrillOptions,
): HierarchyRecord<DrillNode>[] {
  const records = filled(data, loaded);

  /** A level in its order, the smallest ones in a branch of their own, and of those again. */
  const level = (around: HierarchyRecord<Given>, nodes: DrillNode[]): DrillNode[] => {
    if (sort === "value") {
      nodes.sort(
        (a, b) => (b.sum ?? Number.NEGATIVE_INFINITY) - (a.sum ?? Number.NEGATIVE_INFINITY) || 0,
      );
    }
    const most = maxBars === null ? Number.POSITIVE_INFINITY : Math.max(2, Math.floor(maxBars));
    if (nodes.length <= most) return nodes;
    // By size, a loss like a gain. Then each page of them in the order of the level.
    const place = new Map(nodes.map((node, i) => [node, i]));
    const ranked = [...nodes].sort((a, b) => weight(b) - weight(a));
    const pages: DrillNode[][] = [];
    for (let at = 0; at < ranked.length; ) {
      const size = ranked.length - at <= most ? most : most - 1;
      const page = ranked.slice(at, at + size);
      pages.push(page.sort((a, b) => (place.get(a) as number) - (place.get(b) as number)));
      at += size;
    }
    const { given = around.node } = around.node;
    return pages.reduceRight((inner, page, i) => {
      if (inner.length === 0) return page;
      const rest: DrillNode = {
        id: `${around.id}${"//rest".repeat(i + 1)}`,
        name: otherLabel,
        children: inner,
        sum: sumOf(inner),
        given,
        rest: true,
        waits: false,
      };
      return [...page, rest];
    }, [] as DrillNode[]);
  };

  const made = new Map<HierarchyRecord<Given>, DrillNode>();
  for (let i = records.length - 1; i >= 0; i--) {
    const record = records[i] as HierarchyRecord<Given>;
    const { id, name, own, node } = record;
    const given = node.given ?? node;
    const parts = record.children.map((child) => made.get(child) as DrillNode);
    const whole = sumOf(parts);
    // Its own value where that is larger, as in every tree, but not by the noise of adding fractions.
    const sum =
      whole === null || (own !== null && own - whole > Math.abs(own) * 1e-9) ? own : whole;
    const waits = node.children === undefined && hasChildren?.(given) === true;
    const drawn: DrillNode = { id, name, color: node.color, sum, given, rest: false, waits };
    if (waits) {
      // Never shown. It makes the branch one that opens.
      const wait = { id: `${id}//wait`, name: "", sum: null, given, rest: false, waits: false };
      drawn.children = [{ ...wait, value: Number.MIN_VALUE }];
    } else if (parts.length > 0) drawn.children = level(record, parts);
    else drawn.value = weight(drawn) || Number.MIN_VALUE;
    made.set(record, drawn);
  }
  return hierarchy<DrillNode>(made.get(records[0] as HierarchyRecord<Given>) as DrillNode, {
    sort: "none",
  });
}
