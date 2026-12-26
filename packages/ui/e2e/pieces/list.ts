import type { CheckName, Item, Kind } from "../../../../apps/docs/src/content/item.ts";
import { loadItems } from "../../../../scripts/items/load.ts";
import { onlyPieces } from "../../../../scripts/items/only.ts";

/** One page of the app: an example, a block, or every variant of a piece. */
export interface Shown {
  id: string;
  kind: Kind;
  /** The example's file name, "variants" or "block". */
  show: string;
}

/** What there is to see of a piece: its block or its examples, then its table of variants. */
export function pagesOf(item: Item): Shown[] {
  const { id, kind } = item;
  const shows = [
    ...(kind === "block" ? ["block"] : []),
    ...("examples" in item ? item.examples : []),
    ...("variants" in item && item.variants ? ["variants"] : []),
  ];
  return shows.map((show) => ({ id, kind, show }));
}

/** Why a page is let off a check, or `undefined` when it isn't. */
export function exceptionFor(item: Item, show: string, check: CheckName): string | undefined {
  if (!("exceptions" in item)) return undefined;
  return item.exceptions?.find(
    (exception) =>
      exception.check === check && (exception.example === undefined || exception.example === show),
  )?.why;
}

/** Every piece with something to see, with its pages: of all pieces, or of those that ONLY_PIECES names. */
export async function loadPieces(only = onlyPieces()): Promise<{ item: Item; pages: Shown[] }[]> {
  const items = await loadItems();
  return items
    .filter(({ id }) => only?.has(id) ?? true)
    .map((item) => ({ item, pages: pagesOf(item) }))
    .filter(({ pages }) => pages.length > 0);
}
