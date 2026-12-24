import { type RegistryItem, readItem } from "./registry-item";

/** Where shadcn's default aliases put a registry file, e.g. registry/glowyx/ui/x.tsx → components/ui/x.tsx. */
function targetPath(path: string): string {
  return path
    .replace(/^registry\/glowyx\/ui\//, "components/ui/")
    .replace(/^registry\/glowyx\//, "");
}

/** The file as the CLI would write it with shadcn's default aliases. */
function withDefaultAliases(content: string): string {
  return content
    .replaceAll("@/registry/glowyx/ui/", "@/components/ui/")
    .replaceAll("@/registry/glowyx/", "@/");
}

/** The files of a registry item as the CLI writes them into a project, by their path there. */
export function copiedFiles(item: RegistryItem): [path: string, code: string][] {
  return item.files.map(({ path, content }) => [targetPath(path), withDefaultAliases(content)]);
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
 * The paths of these items' files and their npm packages, each followed by those of every item it
 * depends on.
 */
export function collect(...names: string[]) {
  const files = new Set<string>();
  const packages = new Set<string>();
  const items = new Set<string>();
  const visit = (visited: string) => {
    if (items.has(visited)) return;
    const item = readItem(visited);
    items.add(visited);
    for (const [path] of copiedFiles(item)) files.add(path);
    for (const dependency of item.dependencies ?? []) packages.add(packageName(dependency));
    for (const url of item.registryDependencies ?? []) visit(itemName(url));
  };
  for (const name of names) visit(name);
  return { files: [...files], packages: [...packages], items };
}
