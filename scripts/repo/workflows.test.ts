import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const repo = join(import.meta.dirname, "..", "..");
const folder = join(repo, ".github", "workflows");
const workflow = (name: string) => readFileSync(join(folder, name), "utf8");

describe("the docs site's address", () => {
  // docs.yml runs after a merge, so ci.yml has to try the same build before one.
  it.each(["docs.yml", "ci.yml"])("is the package's homepage in %s", (name) => {
    const { homepage } = JSON.parse(readFileSync(join(repo, "packages/ui/package.json"), "utf8"));
    const { origin, pathname } = new URL(homepage);
    const basePath = pathname.replace(/\/$/, "");
    // Only a site below the root of its address has a base path.
    const basePathLine = basePath && ` +DOCS_BASE_PATH: ${basePath}\\n`;
    expect(workflow(name)).toMatch(
      new RegExp(
        `- run: npm run docs:build\\n +env:\\n${basePathLine} +REGISTRY_BASE_URL: ${origin}${basePath}\\n`,
      ),
    );
  });
});

describe("the workflows' npm scripts", () => {
  const { scripts } = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"));
  const runs = readdirSync(folder).flatMap((name) =>
    Array.from(workflow(name).matchAll(/\bnpm (?:run ([\w:-]+)|(test)\b)/g), ([, run, test]) => ({
      name,
      script: run ?? test,
    })),
  );

  it.each(runs)("$name runs $script, which exists", ({ script }) => {
    expect(scripts).toHaveProperty([String(script)]);
  });

  // With it, npm says nothing and succeeds when the script is gone.
  it.each(readdirSync(folder))("%s never skips a missing one", (name) => {
    expect(workflow(name)).not.toContain("--if-present");
  });
});
