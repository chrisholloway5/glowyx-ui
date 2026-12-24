import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { browsers, secondsForPage, shardsFor } from "../../packages/ui/e2e/pieces/shards.ts";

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

describe("ci.yml", () => {
  const [, text = ""] = workflow("ci.yml").split(/^jobs:$/m);
  const jobs = new Map(
    text
      .split(/^ {2}(?=[\w-]+:$)/m)
      .slice(1)
      .map((job) => [job.slice(0, job.indexOf(":")), job] as const),
  );
  const last = jobs.get("passed") ?? "";

  it("ends with one job that needs all others, under a name that stays", () => {
    expect(jobs.size).toBeGreaterThan(5);
    expect(last).toContain("name: CI passed\n");
    expect(last).toContain("if: always()\n");
    const [, needs = ""] = /needs:\s*\[([^\]]*)\]/.exec(last) ?? [];
    expect((needs.match(/[\w-]+/g) ?? []).sort()).toEqual(
      [...jobs.keys()].filter((id) => id !== "passed").sort(),
    );
  });

  // A pull request with a piece's own files and no lists has to be green.
  it("writes the lists in every job, before it does anything else", () => {
    const installing = [...jobs].filter(([, job]) => job.includes("- run: npm ci\n"));
    expect(installing.length).toBeGreaterThan(5);
    for (const [id, job] of installing) {
      const [, after = ""] = job.split("- run: npm ci\n");
      const runs = Array.from(after.matchAll(/run: (.*)/g), ([, run]) => run);
      expect(
        runs.find((run) => run !== "npm run sync -- --check"),
        id,
      ).toBe("npm run sync");
    }
  });

  // 500 pieces have about 1,300 pages. Installing and building come on top, and CI is to take 15 minutes.
  it("splits the pieces so that no job checks them for longer than seven minutes", () => {
    expect(jobs.get("pieces")).toContain(`--project=pieces --workers=${browsers} --shard=`);
    for (const pages of [1, 106, 400, 1300]) {
      const minutes = ((pages / shardsFor(pages)) * secondsForPage) / browsers / 60;
      expect(minutes, `${pages} pages`).toBeLessThan(7);
    }
  });

  it("runs every project of playwright.config.ts", async () => {
    const { default: config } = await import("../../playwright.config.ts");
    const asked = Array.from(text.matchAll(/--project=([\w-]+)/g), ([, name]) => name);
    const projects = config.projects
      ?.map(({ name }) => name)
      .filter((name) => name !== "pieces-app");
    expect(asked.sort()).toEqual(projects?.sort());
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
