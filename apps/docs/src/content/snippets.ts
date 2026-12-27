import type { DrawnItem, HookItem, Item } from "./item.ts";

/** An import statement, one name per line once it would pass 80 characters, as a formatter prints it. */
export function importStatement(names: readonly string[], from: string): string {
  const line = `import { ${names.join(", ")} } from "${from}";`;
  if (line.length <= 80) return line;
  return `import {\n${names.map((name) => `  ${name},`).join("\n")}\n} from "${from}";`;
}

/** Where people import a piece from: the main entry, or its own path when it stands on packages of its own. */
export const entryOf = (item: Pick<Item, "id"> & { ownPackages?: readonly string[] }): string =>
  item.ownPackages ? `glowyx-ui/${item.id}` : "glowyx-ui";

/** A page's usage block: `"use client"` where the code needs it, the glowyx-ui import, any `usageImports`, a blank line, then the usage. */
export function usageSnippet(
  doc: Pick<DrawnItem | HookItem, "id" | "imports" | "usageImports" | "clientUsage" | "usage"> & {
    ownPackages?: readonly string[];
  },
): string {
  const imports = [
    importStatement(doc.imports, entryOf(doc)),
    ...(doc.usageImports ?? []).map((extra) => importStatement(extra.names, extra.from)),
  ];
  const directive = doc.clientUsage ? '"use client";\n\n' : "";
  return `${directive}${imports.join("\n")}\n\n${doc.usage}`;
}
