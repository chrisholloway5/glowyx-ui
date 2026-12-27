/** `ours`: a file as it stands in the repository. `copied`: as the shadcn CLI writes it into an app. */
export type CodeForm = "ours" | "copied";
export type CodeFile = `/code/ours/${string}.json` | `/code/copied/${string}.json#${string}`;

/**
 * Where the coloured text of a file is, by its path from the root of the repository
 * ("apps/docs/src/examples/button-basic.tsx"). scripts/docs/assets/code.ts writes the files: `PackedRuns`.
 */
export const codeFile = (path: string): CodeFile => `/code/ours/${path}.json`;

/** The colours alone of the files of a registry item, by their paths from the root of an app. */
export type CopiedInks = Readonly<Record<string, string>>;

/**
 * Where the colours of a copied file are: the item it comes with, and its path in an app
 * ("components/ui/button.tsx"). Its text is in the registry already (public/r/<item>.json), and there alone.
 */
export const copiedFile = (item: string, path: string): CodeFile =>
  `/code/copied/${item}.json#${path}`;
