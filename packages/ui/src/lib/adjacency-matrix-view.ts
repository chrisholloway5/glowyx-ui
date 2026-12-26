import {
  type DrawnLink,
  type GraphLink,
  type GraphNode,
  graph,
  type LinkedNode,
} from "./graph-data.js";

export type AdjacencyMatrixOrder = "data" | "name" | "links" | "groups";

export interface AdjacencyView {
  /** In the order that is asked for. */
  nodes: readonly LinkedNode[];
  /** Links between the same two nodes are one. Each has the names of its ends. */
  links: readonly (DrawnLink & { from: string; to: string })[];
  /** Neighbours of one group, with how many they are. Empty in any other order. */
  blocks: readonly { group: string | null; span: number }[];
  /** The groups in the order of the data. */
  groups: readonly { name: string; color: string | undefined }[];
  /** Whether links differ in value. Without that a number says nothing. */
  weighted: boolean;
  /** How many pairs point at each other. */
  cycles: number;
  /** The link from a row to a column, by their places in `nodes`. */
  linkAt(row: number, column: number): DrawnLink | undefined;
}

/** The empty places: fainter outside of a group's block, darker where a node would meet itself. */
export const ground = (share: number) =>
  `color-mix(in oklab, var(--muted-foreground, currentColor) ${share}%, var(--card, Canvas))`;
/** Links from one group to another. */
export const betweenColor =
  "color-mix(in oklab, var(--foreground, currentColor) 60%, var(--card, Canvas))";
export const ringColor = "var(--foreground, currentColor)";
/** A cell in a frame, with the card between the two. */
export const ringed = (fill: string) =>
  `linear-gradient(${fill} 0 0) center / calc(100% - 7px) calc(100% - 7px) no-repeat, linear-gradient(var(--card, Canvas) 0 0) center / calc(100% - 3px) calc(100% - 3px) no-repeat, ${ringColor}`;

/** What an adjacency matrix draws. `compare` orders two names, as the reader's language does. */
export function readAdjacency(
  nodes: readonly GraphNode[] | undefined,
  links: readonly GraphLink[],
  directed: boolean,
  order: AdjacencyMatrixOrder | undefined,
  compare: (a: string, b: string) => number,
): AdjacencyView {
  const read = graph(nodes, links, { merge: true, directed, missingValue: 1 });
  const groups = new Map<string, string | undefined>();
  for (const { group, color } of read.nodes) {
    if (group !== null) groups.set(group, groups.get(group) ?? color);
  }
  const places = [...groups.keys()];
  const placeOf = ({ group }: LinkedNode) =>
    group === null ? places.length : places.indexOf(group);
  const degree = ({ outgoing, incoming }: LinkedNode) => outgoing.length + incoming.length;
  const by = order ?? (places.length > 0 ? "groups" : "data");

  const numbers = read.nodes.map((_, number) => number);
  // Sorting is stable, so the data decides between equals.
  if (by !== "data") {
    numbers.sort((i, j) => {
      const [a, b] = [read.nodes[i] as LinkedNode, read.nodes[j] as LinkedNode];
      if (by === "name") return compare(a.name, b.name);
      return by === "links" ? degree(b) - degree(a) : placeOf(a) - placeOf(b);
    });
  }

  const blocks: { group: string | null; span: number }[] = [];
  if (by === "groups" && places.length > 0) {
    for (const number of numbers) {
      const { group } = read.nodes[number] as LinkedNode;
      const last = blocks.at(-1);
      if (last && last.group === group) last.span++;
      else blocks.push({ group, span: 1 });
    }
  }

  const nameOf = (number: number) => (read.nodes[number] as LinkedNode).name;
  const size = read.nodes.length;
  const found = new Map(read.links.map((link) => [link.source * size + link.target, link]));
  const between = (from: number, to: number) =>
    found.get(from * size + to) ?? (directed ? undefined : found.get(to * size + from));
  return {
    nodes: numbers.map((number) => read.nodes[number] as LinkedNode),
    links: read.links.map((link) => ({
      ...link,
      from: nameOf(link.source),
      to: nameOf(link.target),
    })),
    blocks,
    groups: [...groups].map(([name, color]) => ({ name, color })),
    weighted: read.links.some(({ value }) => value !== read.links[0]?.value),
    cycles: directed
      ? read.links.filter(({ source, target }) => source < target && between(target, source)).length
      : 0,
    linkAt: (row, column) => between(numbers[row] as number, numbers[column] as number),
  };
}
