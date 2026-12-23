import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { BlockDoc } from "../content/types";

/** A block's files exactly as they are in the repo, with the names they have there. */
export function readBlockFiles({ slug, files }: Pick<BlockDoc, "slug" | "files">) {
  return files.map((name) => ({
    name,
    code: readFileSync(join(process.cwd(), "src", "blocks", slug, name), "utf8"),
  }));
}
