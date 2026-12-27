import type { Item } from "./item.ts";
import { kinds } from "./kinds.ts";

/**
 * The file a piece is written in, from the root of the repository. A block's is its component, and that
 * of a whole template is what stands on top of its folder. A font has none, and of shared code only the
 * file system knows the folder: `undefined` for both.
 */
export function sourceOf({ kind, id }: Pick<Item, "kind" | "id">): string | undefined {
  if (kind === "block") return `apps/docs/src/blocks/${id}/${id}.tsx`;
  if (kind === "template") return `templates/${id}/README.md`;
  // The default theme is what the package starts from.
  if (kind === "theme" && id === "theme") return "packages/ui/src/styles/tokens.css";
  const { source } = kinds[kind];
  return source && `packages/ui/src/${source.folder}/${id}${source.extension}`;
}
