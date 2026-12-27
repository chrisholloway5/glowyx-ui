/** What a section is made of, from its files. For server files. */
import type { Item } from "../content/item.ts";
import { isDrawn } from "../content/kinds.ts";
import type { BlockFile } from "./block-files";
import { importedNames, pieceWith } from "./public-names";

/** The pieces that a section's files import, by title. */
export function importedBy(files: readonly Pick<BlockFile, "code">[]): Item[] {
  const pieces = files.flatMap(({ code }) => importedNames(code, "glowyx-ui")).map(pieceWith);
  return [...new Set(pieces)].sort((a, b) => a.title.localeCompare(b.title));
}

/** Whether something in it moves by itself: a piece that does has `paused` among its props. */
export const movesWith = (pieces: readonly Item[]): boolean =>
  pieces.some((item) => isDrawn(item) && item.props.some(({ rows }) => "paused" in rows));

/** Whether it is as high as the window by itself, so that there is no room for a header that stays. */
export const fillsWindow = (files: readonly Pick<BlockFile, "code">[]): boolean =>
  files.some(({ code }) => /["\s]h-dvh\b/.test(code));

/** Whether it is the frame of an app and brings the page's main part along, of which a page has only one. */
export const bringsMain = (files: readonly Pick<BlockFile, "code">[]): boolean =>
  files.some(({ code }) => /<(?:AppShellMain|main)\b/.test(code));
