import type { Page } from "@playwright/test";
import type { CheckName, Item, Kind } from "../../../../apps/docs/src/content/item.ts";
import { loadItems } from "../../../../scripts/items/load.ts";
import { onlyPieces } from "../../../../scripts/items/only.ts";
import type { PieceOptions } from "./page.ts";

/** One page of the app: an example, a block, or every variant of a piece. */
export interface Shown {
  id: string;
  kind: Kind;
  /** The example's file name, "variants" or "block". For a whole template, the address of one of its pages. */
  show: string;
  /** How a page is opened that isn't of the pieces' app. */
  open?: (page: Page, shown: Shown, options?: PieceOptions) => Promise<void>;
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
