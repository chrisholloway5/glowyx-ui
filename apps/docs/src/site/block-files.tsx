import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CodeBlock } from "./code-block";

/**
 * A block's files exactly as they are in the repo, with the names they have there: its component,
 * then the others by name.
 */
export function readBlockFiles(id: string) {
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
