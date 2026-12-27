/** What a version holds. The roadmap counts from the last one what is new in the next. */
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Kind } from "../../apps/docs/src/content/item.ts";
import { hasPage, kinds } from "../../apps/docs/src/content/kinds.ts";
import { byPath, type Library, SOURCES } from "../items/library.ts";
import { countsOf, drawingFiles } from "../sync/docs-lists.ts";
import { Problems } from "../sync/problems.ts";
import { themeCounts } from "../theme/write-lists.ts";

/** The contents of the last version. A release writes it (record.ts), and nobody edits it. */
export const RELEASED = "scripts/release/released.json";

/** The plugin that makes the kit for Figma. */
export const KIT = "apps/figma/manifest.json";
/** What the kit's readme says until somebody has made the kit in Figma. Up to then it is being made. */
export const UNTRIED = "hasn't run in Figma itself yet";

export const hasKit = (library: Pick<Library, "root" | "read">) =>
  existsSync(join(library.root, KIT)) && !library.read("apps/figma/README.md").includes(UNTRIED);

export interface Contents {
  version: string;
  /** The ids of its pieces, by kind. Shared code isn't among them. */
  pieces: Readonly<Partial<Record<Kind, readonly string[]>>>;
  /** What has no ids. An icon counts once, however many styles it has. 0.1.0 had no icons and no ready-made styles, and didn't count the rest. */
  counts: Readonly<Partial<Record<"looks" | "icons" | "styles" | "variables" | "kits", number>>>;
}

export function lastRelease({ read }: Pick<Library, "read">): Contents {
  try {
    return JSON.parse(read(RELEASED));
  } catch {
    throw new Problems(`${RELEASED}: isn't JSON any more. Take the side with the later version.`);
  }
}

/**
 * The ready-made styles: the entry they belong to, how the names of their classes begin, and what several
 * are called. A second class for the same style isn't counted: a gradient from a point, or a shadow that
 * the theme has as a variable.
 */
const styleSorts = [
  { id: "effect-shadows", begins: "shadow-(?!step-|role-|inset-)", title: "shadows" },
  { id: "effect-gradients", begins: "gradient-", title: "gradients" },
  { id: "effect-glass", begins: "glass-", title: "frosted surfaces" },
  { id: "effect-lines", begins: "edge-", title: "edges" },
  { id: "effect-lines", begins: "rule-", title: "dividers" },
];

/** How many ready-made styles there are of each sort, for the sorts that the library has. */
export const stylesOf = ({ byId, read }: Pick<Library, "byId" | "read">) =>
  styleSorts
    .filter(({ id }) => byId.has(id))
    .map(({ id, begins, title }) => {
      const css = read(`${SOURCES}/themes/${id}.css`);
      return { id, title, count: css.match(new RegExp(`^@utility ${begins}`, "gm"))?.length ?? 0 };
    });

/** What the library holds now, under the version that this becomes. */
export function contentsOf(library: Library, version: string) {
  const ids = (kind: string) =>
    library.items
      .filter((item) => hasPage(item) && item.kind === kind)
      .map(({ id }) => id)
      .sort(byPath);
  return {
    version,
    pieces: Object.fromEntries(
      Object.keys(kinds)
        .map((kind) => [kind, ids(kind)] as const)
        .filter(([, own]) => own.length > 0),
    ),
    counts: {
      looks: countsOf(library).looks,
      icons: drawingFiles(library).length,
      styles: stylesOf(library).reduce((sum, { count }) => sum + count, 0),
      variables: themeCounts(library).variables,
      ...(hasKit(library) ? { kits: 1 } : {}),
    },
  } satisfies Contents;
}
