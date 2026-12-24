/** Small made-up libraries, for the tests of the scripts that read one. */
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { ENTRIES } from "./load.ts";

/** Writes files into a new folder and returns its path. Each is named from there. */
export function folderOf(files: Readonly<Record<string, string>>): string {
  const root = mkdtempSync(join(tmpdir(), "glowyx-library-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

const rest = {
  component: { category: "forms", variants: null },
  chart: { category: "charts", variants: null },
  effect: { category: "text-effects", variants: null },
  icon: { category: "icons", variants: null },
  hook: { category: "hooks" },
  block: { category: "app-templates" },
  theme: { category: "themes" },
  font: { category: "typography" },
  lib: {},
} as const;

/** An entry with what the scripts read. Give what matters to the test. */
export function entry(kind: Item["kind"], id: string, more: object = {}): Record<string, string> {
  const drawn = ["component", "chart", "effect", "icon", "hook"].includes(kind);
  const item = {
    kind,
    id,
    title: id,
    description: "What it is for.",
    ...rest[kind],
    ...(drawn && { examples: [`${id}-basic`] }),
    ...more,
  };
  return { [`${ENTRIES}/${id}.ts`]: `export default ${JSON.stringify(item)};\n` };
}

/** An example that a piece names. */
export function example(name: string): Record<string, string> {
  return {
    [`apps/docs/src/examples/${name}.tsx`]:
      "export default function Example() {\n  return null;\n}\n",
  };
}
