import type { Metadata } from "next";
import type { PageItem } from "../../content/item.ts";

/** The title and description of a piece's page, or of the page that shows a block alone. */
export function metadataOf({ title, description }: PageItem, { alone = false } = {}): Metadata {
  return { title: alone ? `${title}, full page` : title, description };
}
