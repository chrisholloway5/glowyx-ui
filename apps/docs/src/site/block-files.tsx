import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sourceUrl } from "../content/site.ts";
import { type CodeForm, codeFile, copiedFile } from "./code/code-file";
import { CodeFiles } from "./code/code-files";

export interface BlockFile {
  name: string;
  code: string;
}

const linesOf = (code: string) => code.trimEnd().split("\n").length;

/**
 * A block's files exactly as they are in the repo, with the names they have there: its component,
 * then the others by name.
 */
export function readBlockFiles(id: string): BlockFile[] {
  const folder = join(process.cwd(), "src", "blocks", id);
  const main = `${id}.tsx`;
  const others = readdirSync(folder).filter(
    (name) => name !== main && !/\.test\.tsx?$/.test(name) && /\.(?:tsx?|css|json)$/.test(name),
  );
  return [main, ...others.sort()].map((name) => ({
    name,
    code: readFileSync(join(folder, name), "utf8"),
  }));
}

/** How much there is to copy: "2 files, 728 lines". */
export function sizeOf(files: readonly BlockFile[]): string {
  const lines = files.reduce((sum, { code }) => sum + linesOf(code), 0);
  return `${files.length} ${files.length === 1 ? "file" : "files"}, ${lines.toLocaleString("en")} lines`;
}

/**
 * A block's files by name, each to open or to copy: they run to hundreds of lines. `ours` is a file as
 * it stands in the repository, `copied` as the CLI writes it into an app.
 */
export function BlockFiles({
  id,
  form,
  files,
}: {
  id: string;
  form: CodeForm;
  files: readonly BlockFile[];
}) {
  return (
    <CodeFiles
      files={files.map(({ name, code }) => {
        const path = `apps/docs/src/blocks/${id}/${name}`;
        const title = form === "copied" ? `components/${id}/${name}` : name;
        return {
          file: form === "copied" ? copiedFile(id, title) : codeFile(id, path),
          title,
          source: sourceUrl(path),
          lines: linesOf(code),
        };
      })}
    />
  );
}
