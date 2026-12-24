import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..");
const { exports } = JSON.parse(readFileSync(join(root, "packages/ui/package.json"), "utf8"));

/** Every stylesheet of the package that its sources or the docs tell somebody to use. */
function named(folder: string): string[] {
  return readdirSync(join(root, folder), { recursive: true, encoding: "utf8" })
    .filter((file) => /\.(css|tsx?)$/.test(file) && !/\.test\.tsx?$/.test(file))
    .flatMap((file) => [
      ...readFileSync(join(root, folder, file), "utf8").matchAll(/glowyx-ui\/([\w/-]+\.css)\b/g),
    ])
    .map(([, name]) => String(name));
}

describe("the package's stylesheets", () => {
  const names = [...new Set([...named("packages/ui/src"), ...named("apps/docs/src/content")])];

  it.each(names)("exports %s, which somebody is told to import", (name) => {
    expect(Object.keys(exports)).toContain(`./${name}`);
  });
});
