/** What a template is made of, from its files. For server files. */
import type { Item } from "../content/item.ts";
import { isDrawn } from "../content/kinds.ts";
import type { BlockFile } from "./block-files";
import { importedNames, pieceWith } from "./public-names";

/** The pieces that a template's files import, by title. */
export function importedBy(files: readonly Pick<BlockFile, "code">[]): Item[] {
  const pieces = files.flatMap(({ code }) => importedNames(code, "glowyx-ui")).map(pieceWith);
  return [...new Set(pieces)].sort((a, b) => a.title.localeCompare(b.title));
}

/** Whether something in it moves by itself: a piece that does has `paused` among its props. */
export const movesWith = (pieces: readonly Item[]): boolean =>
  pieces.some((item) => isDrawn(item) && item.props.some(({ rows }) => "paused" in rows));
