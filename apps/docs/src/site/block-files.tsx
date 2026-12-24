import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { BlockDoc } from "../content/types";
import { CodeBlock } from "./code-block";

/** A block's files exactly as they are in the repo, with the names they have there. */
export function readBlockFiles({ slug, files }: Pick<BlockDoc, "slug" | "files">) {
  return files.map((name) => ({
    name,
    code: readFileSync(join(process.cwd(), "src", "blocks", slug, name), "utf8"),
  }));
}

/** A block's files, each in a box that scrolls: they run to hundreds of lines. */
export function BlockFiles({ files }: { files: { name: string; code: string }[] }) {
  return (
    <div className="flex flex-col gap-3 [&_pre]:max-h-96">
      {files.map(({ name, code }) => (
        <CodeBlock key={name} title={name} lang="tsx" code={code} />
      ))}
    </div>
  );
}
