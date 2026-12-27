/** How a file of the copy registry (public/r/<id>.json) arrives in somebody's app. For Node and server files alike. */

export interface RegistryItem {
  name: string;
  dependencies?: string[];
  registryDependencies?: string[];
  files: { path: string; content: string }[];
}

/** Where shadcn's default aliases put a registry file, e.g. registry/glowyx/ui/x.tsx → components/ui/x.tsx. */
export function targetPath(path: string): string {
  return path
    .replace(/^registry\/glowyx\/ui\//, "components/ui/")
    .replace(/^registry\/glowyx\//, "");
}

/** The file as the CLI would write it with shadcn's default aliases. */
export function withDefaultAliases(content: string): string {
  return content
    .replaceAll("@/registry/glowyx/ui/", "@/components/ui/")
    .replaceAll("@/registry/glowyx/", "@/");
}

/** "@base-ui/react@^1.10.0" → "@base-ui/react" */
export function packageName(dependency: string): string {
  return dependency.replace(/(.)@[^@/]*$/, "$1");
}

/** "https://…/r/card.json" → "card" */
export function itemName(url: string): string {
  return url.slice(url.lastIndexOf("/") + 1).replace(/\.json$/, "");
}

/**
 * The files and npm packages of some items, each followed by those of every item it depends on, and
 * the ids of all of them. A file's path is the one it has in an app; its text is still the registry's.
 * `itemOf` has the item that each file is from.
 */
export function withAllItNeeds(ids: Iterable<string>, read: (id: string) => RegistryItem) {
  const files = new Map<string, string>();
  const itemOf = new Map<string, string>();
  const packages = new Set<string>();
  const items = new Set<string>();
  const visit = (id: string) => {
    if (items.has(id)) return;
    items.add(id);
    const item = read(id);
    for (const { path, content } of item.files) {
      const target = targetPath(path);
      if (files.has(target)) continue;
      files.set(target, content);
      itemOf.set(target, id);
    }
    for (const dependency of item.dependencies ?? []) packages.add(packageName(dependency));
    for (const url of item.registryDependencies ?? []) visit(itemName(url));
  };
  for (const id of ids) visit(id);
  return { files, itemOf, packages: [...packages], items };
}
