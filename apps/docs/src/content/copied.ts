import { readRepo } from "./repo.ts";
import { importStatement } from "./snippets.ts";

const BARREL = "packages/ui/src/index.ts";
/** Files that only pass on what another package has: whoever copies takes it from there. */
const PASSED_ON =
  /^(?:\s*(?:\/\*[\s\S]*?\*\/|\/\/.*))*\s*export \{[^}]*\} from "(@base-ui\/[^"]+)";\s*$/;

let homes: Map<string, string> | undefined;

/** Where the CLI puts what stands at this path of the barrel, as a project imports it. */
function copiedPath(path: string): string {
  const source = readRepo(`packages/ui/src/${path}.ts${path.startsWith("components/") ? "x" : ""}`);
  const elsewhere = PASSED_ON.exec(source)?.[1];
  if (elsewhere) return elsewhere;
  return `@/${path.replace(/^components\/\w+\//, "components/ui/")}`;
}

/** The path that a copied project imports a name of glowyx-ui from. */
function homeOf(name: string): string {
  if (!homes) {
    homes = new Map();
    const statements = /export (?:type )?\{([^}]*)\} from "\.\/([^"]+)\.js"/g;
    for (const [, names = "", path = ""] of readRepo(BARREL).matchAll(statements)) {
      for (const each of names.split(",")) {
        const exported = each.trim().replace(/^type /, "");
        if (exported) homes.set(exported, path);
      }
    }
  }
  const path = homes.get(name);
  if (!path) throw new Error(`"${name}" is not an export of ${BARREL}`);
  return copiedPath(path);
}

const IMPORT = /^import (type )?\{([^}]*)\} from "glowyx-ui(?:\/[\w-]+)?";$/gm;

/** The names of an import from glowyx-ui as they stand there, by the path a copy takes them from. */
function byHome(names: string): Map<string, string[]> {
  const found = new Map<string, string[]>();
  for (const each of names.split(",")) {
    const written = each.trim();
    if (!written) continue;
    const home = homeOf(written.replace(/^type /, "").replace(/ as .+$/, ""));
    found.set(home, [...(found.get(home) ?? []), written]);
  }
  return new Map([...found].sort(([a], [b]) => (a < b ? -1 : 1)));
}

/**
 * Code that imports from glowyx-ui, as somebody writes it who copied the components with the CLI:
 * each name from its own file. Everything else stays letter for letter. A name that the package
 * doesn't export throws. For build time only.
 */
export function copied(code: string): string {
  return code.replace(IMPORT, (_, type: string | undefined, names: string) =>
    [...byHome(names)]
      .map(([home, taken]) =>
        type
          ? importStatement(taken, home).replace(/^import /, "import type ")
          : importStatement(taken, home),
      )
      .join("\n"),
  );
}

/** The files that some code needs once it is copied, such as "@/components/ui/button". */
export function copiedFrom(code: string): string[] {
  const homes = [...code.matchAll(IMPORT)].flatMap(([, , names = ""]) => [...byHome(names).keys()]);
  return [...new Set(homes)].sort();
}
