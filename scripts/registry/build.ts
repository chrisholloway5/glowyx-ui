/**
 * Builds the copy registry: `node scripts/registry/build.ts [--base-url <url>] [--out <dir>]`.
 * Writes <out>/r/<name>.json for every item in registry.json, plus <out>/r/registry.json.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { loadLibrary } from "../items/library.ts";
import { apartExports } from "../sync/package-lists.ts";
import {
  defaultValues,
  isThemed,
  loadGroups,
  roleDefaults,
  wireframeValues,
} from "../theme/tokens.ts";
import {
  buildItem,
  type ManifestItem,
  outputPathFor,
  parseBarrel,
  SRC_ROOT,
  targetFor,
} from "./lib.ts";

const repo = join(import.meta.dirname, "..", "..");
const { values } = parseArgs({
  options: {
    "base-url": { type: "string", default: "http://localhost:4319" },
    out: { type: "string", default: "apps/docs/public" },
  },
});
const baseUrl = (values["base-url"] ?? "").replace(/\/$/, "");
const outDir = join(resolve(repo, values.out ?? "apps/docs/public"), "r");

const read = (path: string) => readFileSync(join(repo, path), "utf8");
const manifest = JSON.parse(read("registry.json")) as { items: ManifestItem[] } & Record<
  string,
  unknown
>;
const pkg = JSON.parse(read("packages/ui/package.json")) as {
  dependencies: Record<string, string>;
  peerDependencies: Record<string, string>;
};
const groups = loadGroups();
const tokens = defaultValues(groups);
const wireframe = wireframeValues(groups);
const roles = roleDefaults(groups);
const painted = groups.flatMap(({ tokens }) => tokens.filter(isThemed).map(({ name }) => name));
const names = `${read(`${SRC_ROOT}/index.ts`)}\n${apartExports(await loadLibrary())}`;
const barrel = parseBarrel(names, manifest.items);

mkdirSync(outDir, { recursive: true });
for (const item of manifest.items) {
  const built = buildItem(item, {
    baseUrl,
    tokens,
    wireframe,
    painted,
    roles,
    // The optional peers too: whoever copies a piece that stands on one gets it installed.
    pkgDeps: { ...pkg.peerDependencies, ...pkg.dependencies },
    barrel,
    read,
  });
  writeFileSync(join(outDir, `${item.name}.json`), `${JSON.stringify(built, null, 2)}\n`);
}

/** shadcn takes a bare name for an item of its own, so the index gives addresses, as the items do. */
const addresses = (names: string[]) => names.map((name) => `${baseUrl}/r/${name}.json`);
const index = {
  ...manifest,
  items: manifest.items.map((item) => ({
    ...item,
    files: item.files.map((file) => ({
      ...file,
      path: outputPathFor(file.path),
      target: targetFor(file.path),
    })),
    ...(item.registryDependencies && {
      registryDependencies: addresses(item.registryDependencies),
    }),
  })),
};
writeFileSync(join(outDir, "registry.json"), `${JSON.stringify(index, null, 2)}\n`);

console.log(`registry: ${manifest.items.length} items → ${values.out}/r`);
