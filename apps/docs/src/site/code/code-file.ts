import type { PackedRuns } from "./runs.ts";

/** `ours`: a file as it stands in the repository. `copied`: as the shadcn CLI writes it into an app. */
export type CodeForm = "ours" | "copied";

/** The file that holds the code of a whole piece, and which part of it is meant. */
export type CodeFile = `/code/${CodeForm}/${string}.json#${string}`;

/** All our own files that the page of a piece shows, by their names: its examples, or those of a section. */
export type OurCode = Readonly<Record<string, PackedRuns>>;

/**
 * Where the coloured text of a file of ours is: the piece whose page shows it, and its path in the repository
 * ("apps/docs/src/examples/button-basic.tsx"). scripts/docs/assets/code.ts writes the files.
 */
export const codeFile = (piece: string, path: string): CodeFile =>
  `/code/ours/${piece}.json#${path.slice(path.lastIndexOf("/") + 1)}`;

/** The colours alone of the files of a registry item, by their paths from the root of an app. */
export type CopiedInks = Readonly<Record<string, string>>;

/**
 * Where the colours of a copied file are: the item it comes with, and its path in an app
 * ("components/ui/button.tsx"). Its text is in the registry already (public/r/<item>.json), and there alone.
 */
export const copiedFile = (item: string, path: string): CodeFile =>
  `/code/copied/${item}.json#${path}`;

/** The file to fetch, and the part of it. */
export function partsOf(file: CodeFile): [address: string, part: string] {
  const at = file.indexOf("#");
  return [file.slice(0, at), file.slice(at + 1)];
}
