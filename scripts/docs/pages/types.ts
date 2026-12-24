import type { Item } from "../../../apps/docs/src/content/item.ts";

/** Files for apps/docs/src, by path. They stand in a route group `(pieces)` or in generated/: Git ignores both. */
export type PageWriter = (all: readonly Item[]) => ReadonlyMap<string, string>;

/** Files for apps/docs/public, by path; Git ignores them. `only`: just what these pieces need. */
export type AssetWriter = (
  all: readonly Item[],
  only?: ReadonlySet<string>,
) => Promise<ReadonlyMap<string, string | Uint8Array>>;
