import { readFileSync } from "node:fs";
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
    expect(workflow(name)).toMatch(
      new RegExp(
        `- run: npm run docs:build\\n +env:\\n +DOCS_BASE_PATH: ${basePath}\\n +REGISTRY_BASE_URL: ${origin}${basePath}\\n`,
      ),
    );
  });
});
