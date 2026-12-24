/** The items of registry.json, from which scripts/registry builds what the shadcn CLI copies. */
import type { FontItem, Item } from "../../apps/docs/src/content/item.ts";
import { blockFiles, type Library, SOURCES, sourcesOf } from "../items/library.ts";
import { sourceOf } from "../items/load.ts";
import type { ManifestItem } from "../registry/lib.ts";

/** A font as the CLI reads it. `family` becomes the value of the variable. */
export interface RegistryFont {
  family: string;
  provider: "google";
  import: string;
  variable: string;
  weight?: readonly string[];
  subsets: readonly string[];
  dependency: string;
}

function fontOf({ font }: FontItem): RegistryFont {
  // Fontsource calls a variable font "Inter Variable".
  const family = font.dependency.startsWith("@fontsource-variable/")
    ? `${font.family} Variable`
    : font.family;
  return {
    family: `'${family}', ${font.fallback}`,
    provider: "google",
    import: font.import,
    variable: font.variable,
    ...(font.weights && { weight: font.weights }),
    subsets: font.subsets,
    dependency: font.dependency,
  };
}

/** What an item is to the CLI, and its files, each with what decides where the CLI puts it. */
function typeAndFiles(library: Library, item: Item): Pick<ManifestItem, "type" | "files"> {
  const all = (type: string, paths: readonly string[]) => paths.map((path) => ({ path, type }));
  switch (item.kind) {
    case "theme":
      return { type: "registry:theme", files: [] };
    case "font":
      return { type: "registry:font", files: [] };
    case "block":
      return {
        type: "registry:block",
        files: all("registry:component", blockFiles(library, item.id)),
      };
    case "hook":
      return { type: "registry:hook", files: all("registry:hook", [sourceOf(item) ?? ""]) };
    case "lib": {
      const paths = sourcesOf(library, item.id);
      if (paths[0]?.startsWith(`${SOURCES}/hooks/`)) {
        return { type: "registry:hook", files: all("registry:hook", paths) };
      }
      if (paths[0]?.startsWith(`${SOURCES}/lib/`)) {
        return { type: "registry:lib", files: all("registry:lib", paths) };
      }
      return { type: "registry:component", files: all("registry:ui", paths) };
    }
    default:
      return { type: "registry:ui", files: all("registry:ui", [sourceOf(item) ?? ""]) };
  }
}

/** One item for each piece, in the order of every list. What only the package passes on has none. */
export function registryItems(library: Library): ManifestItem[] {
  return library.items
    .filter((item) => !(item.kind === "lib" && item.packageOnly))
    .map((item) => {
      const { type, files } = typeAndFiles(library, item);
      return {
        name: item.id,
        type,
        title: item.title,
        description: item.description,
        files,
        ...(item.needs && { registryDependencies: [...item.needs] }),
        ...(item.kind === "font" && { font: fontOf(item) }),
      };
    });
}
