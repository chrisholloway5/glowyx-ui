import { existsSync } from "node:fs";
import { join } from "node:path";
import { blockFiles, type Library } from "../../../../scripts/items/library.ts";
import { react18 } from "../react.ts";
import type { Shown } from "./list.ts";

/**
 * Whether a page's own files import something from React that React 18 doesn't have, such as
 * useActionState. Only the files of examples and blocks may: the library itself works on both.
 */
export function needsReact19(
  library: Library,
  { id, show, kind }: Pick<Shown, "id" | "show" | "kind">,
): boolean {
  const files =
    kind === "block"
      ? blockFiles(library, id)
      : [`apps/docs/src/${show === "variants" ? `variants/${id}` : `examples/${show}`}.tsx`];
  return files
    .filter((path) => existsSync(join(library.root, path)))
    .flatMap((path) => library.facts(path).imports)
    .some(({ from, names }) => from === "react" && names.some((name) => !(name in react18)));
}
