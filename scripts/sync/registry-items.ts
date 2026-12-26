/** The items of registry.json, from which scripts/registry builds what the shadcn CLI copies. */
import type { Item } from "../../apps/docs/src/content/item.ts";
import { blockFiles, type Library, SOURCES, sourcesOf } from "../items/library.ts";
import { sourceOf } from "../items/load.ts";
import { fontForCli } from "../registry/font.ts";
import type { ManifestItem } from "../registry/lib.ts";

/** What an item is to the CLI, and its files, each with what decides where the CLI puts it. */
function typeAndFiles(library: Library, item: Item): Pick<ManifestItem, "type" | "files"> {
  const all = (type: string, paths: readonly string[]) => paths.map((path) => ({ path, type }));
  switch (item.kind) {
    case "theme":
      // Ready styles stay a file of their own in the project. The CLI can't write all of their CSS into
      // a stylesheet: inside a media query it loses the class before a pseudo-element.
      return "examples" in item
        ? { type: "registry:item", files: all("registry:file", [sourceOf(item) ?? ""]) }
        : { type: "registry:theme", files: [] };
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

/**
 * One item for each piece, in the order of every list. What only the package passes on has none, and
 * neither has a whole template: that is a project to start with, and nothing to copy into one.
 */
export function registryItems(library: Library): ManifestItem[] {
  return library.items
    .filter((item) => item.kind !== "template" && !(item.kind === "lib" && item.packageOnly))
    .map((item) => {
      const { type, files } = typeAndFiles(library, item);
      return {
        name: item.id,
        type,
        title: item.title,
        description: item.description,
        files,
        ...(item.needs && { registryDependencies: [...item.needs] }),
        ...(item.kind === "font" && { font: fontForCli(item.font) }),
      };
    });
}
