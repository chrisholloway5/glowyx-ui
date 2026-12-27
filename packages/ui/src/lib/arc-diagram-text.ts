import { seriesStyle } from "./chart-marks.js";
import { fillTemplate } from "./chart-summary.js";
import type { Graph, LinkedNode } from "./graph-data.js";

/** The words that the diagram writes itself, for another language. */
export interface ArcDiagramText {
  /** Before the number of a name's links. Default "Links". */
  links: string;
  /** Before the names it is linked with. Default "Linked with". */
  linked: string;
  /** The same with `sides="two"`, for links further along the row and back. Default "To" and "From". */
  to: string;
  from: string;
  /** Default "Group" and "Value". */
  group: string;
  value: string;
  /** Default "{names} and {count} more". */
  more: string;
  /** For the summary. Default "{names} names, {links} links. {name} has the most: {most}." */
  summary: string;
  /** The same where nothing is linked. Default "Names: {names}. No links." */
  unlinked: string;
  /** The button below a diagram whose names can be picked. Default "Select {name}" and "Deselect {name}". */
  select: string;
  deselect: string;
  /** Stands there before anybody was on a name. Default "Point at a name to select it". */
  choose: string;
}

export const arcWords: ArcDiagramText = {
  links: "Links",
  linked: "Linked with",
  to: "To",
  from: "From",
  group: "Group",
  value: "Value",
  more: "{names} and {count} more",
  summary: "{names} names, {links} links. {name} has the most: {most}.",
  unlinked: "Names: {names}. No links.",
  select: "Select {name}",
  deselect: "Deselect {name}",
  choose: "Point at a name to select it",
};

/** Most names in one list. */
const LISTED = 12;

/** How many links a node has. One to itself is in both of its lists, and counts once. */
export const linkCount = ({ outgoing, incoming }: LinkedNode): number =>
  new Set([...outgoing, ...incoming]).size;

/** The whole diagram in a sentence. Of several with the most links it names the first. */
export function arcSummary({ nodes, links }: Graph, words: ArcDiagramText): string {
  const counts = nodes.map(linkCount);
  const most = Math.max(0, ...counts);
  return fillTemplate(links.length > 0 ? words.summary : words.unlinked, {
    names: nodes.length,
    links: links.length,
    name: nodes[counts.indexOf(most)]?.name ?? "",
    most,
  });
}

export interface ArcFactsOptions {
  net: Graph;
  /** The nodes that each is linked with. */
  linked: readonly (readonly number[])[];
  /** Where each stands in the row: names are listed in that order. */
  places: readonly number[];
  words: ArcDiagramText;
  /** Whether any node has a group. */
  grouped: boolean;
  /** Whether links there and back are told apart. */
  two: boolean;
  /** Writes a node's own amount. Without it the amount isn't told. */
  amount: ((value: number | null) => string) | undefined;
}

/**
 * What is known of a node: the cells of its row in the table, the lines of the tooltip and the words of the slider. Every
 * node has the same lines, and one that knows nothing is empty.
 */
export function arcFacts(
  node: number,
  { net, linked, places, words, grouped, two, amount }: ArcFactsOptions,
): { label: string; value: string }[] {
  const own = net.nodes[node];
  if (!own) return [];
  const listOf = (nodes: readonly number[]) => {
    const names = [...nodes]
      .sort((a, b) => (places[a] as number) - (places[b] as number))
      .map((each) => net.nodes[each]?.name);
    const some = names.slice(0, LISTED).join(", ");
    return names.length > LISTED
      ? fillTemplate(words.more, { names: some, count: names.length - LISTED })
      : some;
  };
  const ends = (links: readonly number[], end: "source" | "target") =>
    listOf(links.map((link) => net.links[link]?.[end] as number));
  return [
    ...(grouped ? [{ label: words.group, value: own.group ?? "" }] : []),
    ...(amount ? [{ label: words.value, value: amount(own.value) }] : []),
    { label: words.links, value: String(linkCount(own)) },
    ...(two
      ? [
          { label: words.to, value: ends(own.outgoing, "target") },
          { label: words.from, value: ends(own.incoming, "source") },
        ]
      : [{ label: words.linked, value: listOf(linked[node] ?? []) }]),
  ];
}

/** The one row of numbers that the diagram hands to other charts: how many links each name has. */
export const arcSeries = (label: string) =>
  [
    {
      ...seriesStyle(0),
      key: "links",
      label,
      index: 0,
      hidden: false,
      dimmed: false,
      muted: false,
      axis: "start",
      swatch: "dot",
    },
  ] as const;
