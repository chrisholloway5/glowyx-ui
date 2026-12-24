/** What the gallery of templates knows of each: for the page, its data file and its tests alike. */
import {
  type BlockFamily,
  type BlockKind,
  blockKinds,
  familiesOf,
  isFamily,
  isKind,
  kindOf,
  type Trade,
  templateWords,
  tradesOf,
} from "../content/families.ts";
import type { BlockItem } from "../content/item.ts";
import type { ScreenWidth } from "./block-screens.ts";
import type { NameRow } from "./find-pieces.ts";

export interface TemplateRow {
  id: string;
  title: string;
  description: string;
  keywords: readonly string[];
  family?: BlockFamily;
  /** Only where they aren't its family's. */
  trades?: readonly Trade[];
  /** The screens that it has been photographed on. */
  pictures: readonly ScreenWidth[];
}

/** Where scripts/docs/assets/templates.ts writes the rows of all templates, in the gallery's order. */
export const ROWS = "templates.json";

/** How many cards the gallery has at first, and how many each press adds. All of its columns divide it. */
export const PAGE = 24;

/**
 * Which kind comes when, while nothing is chosen: whole pages first, and what is a bar at the edge of
 * a page last. The first two dozen cards show one of each.
 */
export const firstKinds = [
  "landing",
  "dashboards",
  "shop",
  "heroes",
  "social",
  "pricing",
  "bookings",
  "features",
  "work",
  "assistants",
  "proof",
  "accounts",
  "phone",
  "writing",
  "settings",
  "contact",
  "pages",
  "frames",
] as const satisfies readonly BlockKind[];

/** One of each list in turn, until all are used up. */
export function inTurn<T>(lists: readonly (readonly T[])[]): T[] {
  const longest = Math.max(0, ...lists.map((list) => list.length));
  return Array.from({ length: longest }, (_, place) =>
    lists.flatMap((list) => list.slice(place, place + 1)),
  ).flat();
}

/**
 * The order of the gallery: a template of every kind in turn, and in each kind one of every family.
 * So whoever only looks sees what there is, and not seven pages called "About". A template without a
 * family comes after them.
 */
export function inGalleryOrder<T extends { family?: BlockFamily | undefined }>(
  items: readonly T[],
): T[] {
  const of = (family: BlockFamily) => items.filter((item) => item.family === family);
  return inTurn([
    ...firstKinds.map((kind) => inTurn(familiesOf(kind).map(of))),
    items.filter(({ family }) => !family),
  ]);
}

export function rowOf(
  { id, title, description, keywords, family, trades }: BlockItem,
  pictures: readonly (ScreenWidth | null)[] = [],
): TemplateRow {
  return {
    id,
    title,
    description,
    keywords,
    ...(family && { family }),
    ...(trades && { trades }),
    pictures: pictures.filter((width) => width !== null),
  };
}

/** A template as the search knows it, so that both find the same. */
export const nameRow = (row: TemplateRow): NameRow => [
  row.id,
  row.title,
  templateWords(row).join(", "),
  "",
  "",
];

export interface Chosen {
  /** A kind or one of its families. */
  kind?: BlockKind | BlockFamily;
  trade?: Trade;
}

export const fits = (row: Pick<TemplateRow, "family" | "trades">, { kind, trade }: Chosen) =>
  (!kind || row.family === kind || (row.family !== undefined && kindOf(row.family) === kind)) &&
  (!trade || tradesOf(row).includes(trade));

/** The kind that a choice stands in: its own, or its family's. */
export function chosenKind(kind: string | undefined): BlockKind | undefined {
  if (kind === undefined) return undefined;
  if (isKind(kind)) return kind;
  return isFamily(kind) ? kindOf(kind) : undefined;
}

/** How many templates each kind and family has, those with none left out. */
export type KindCounts = readonly (readonly [
  kind: BlockKind,
  count: number,
  families: readonly (readonly [BlockFamily, number])[],
])[];

export function countKinds(rows: readonly Pick<TemplateRow, "family">[]): KindCounts {
  const counts = new Map<BlockFamily, number>();
  for (const { family } of rows) if (family) counts.set(family, (counts.get(family) ?? 0) + 1);
  return blockKinds.flatMap((kind) => {
    const families = familiesOf(kind).flatMap((id) => {
      const count = counts.get(id);
      return count ? [[id, count] as const] : [];
    });
    const sum = families.reduce((total, [, count]) => total + count, 0);
    return sum > 0 ? [[kind, sum, families] as const] : [];
  });
}

/** The same kinds and families with the numbers of other rows: 0 where nothing is left. */
export function recount(
  counts: KindCounts,
  rows: readonly Pick<TemplateRow, "family">[],
): KindCounts {
  const now = new Map(countKinds(rows).map((kind) => [kind[0], kind] as const));
  return counts.map(([id, , families]) => {
    const [, count = 0, left = []] = now.get(id) ?? [];
    const each = new Map(left);
    return [id, count, families.map(([family]) => [family, each.get(family) ?? 0] as const)];
  });
}
