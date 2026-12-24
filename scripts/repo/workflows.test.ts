import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { describe, expect, it } from "vitest";
import { recipes } from "../../apps/docs/src/content/recipes.ts";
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

  // Without one a job that hangs stops the merge, and a release, for six hours.
  it("gives every job a time by which it has to be done", () => {
    for (const [id, job] of jobs) expect(job, id).toMatch(/^ {4}timeout-minutes: \d\d$/m);
  });

  it.each(["ci.yml", "docs.yml"])("%s gets its browsers with a second try", (name) => {
    expect(workflow(name)).toContain("- run: bash scripts/repo/browsers.sh chromium");
    expect(workflow(name)).not.toContain("playwright install");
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

describe("docs.yml", () => {
  const text = workflow("docs.yml");
  const [, jobs = ""] = text.split(/^jobs:$/m);
  const jobOf = (id: string) =>
    jobs.split(/^ {2}(?=[\w-]+:$)/m).find((job) => job.startsWith(`${id}:`)) ?? "";
  const build = jobOf("build");

  it("runs once a day, because the site says what npm has", () => {
    expect(text).toContain('schedule:\n    - cron: "17 5 * * *"\n');
  });

  it("asks npm before it builds, and stops when npm doesn't answer", () => {
    const ask =
      '- shell: bash\n        run: npm view glowyx-ui version exports --json | node scripts/docs/ask-npm.ts >> "$GITHUB_ENV"\n';
    expect(build).toContain(ask);
    expect(build.indexOf(ask)).toBeLessThan(build.indexOf("npm run docs:build"));
  });

  it("goes online without pictures when none are to be taken, or some failed", () => {
    expect(jobOf("pictures")).toContain("if: needs.plan.outputs.jobs != '[]'\n");
    expect(jobOf("pictures")).toContain("    continue-on-error: true\n");
    // Without these words a job is skipped when one long before it was.
    expect(build).toMatch(/^ {4}if: \$\{\{ !cancelled\(\) \}\}$/m);
    expect(jobOf("deploy")).toMatch(/!cancelled\(\) && needs\.build\.result == 'success'/);
    expect(jobOf("live")).toMatch(/!cancelled\(\) && needs\.deploy\.result == 'success'/);
  });

  it("deploys nothing that is over its limits", () => {
    const [weighed, sent] = ["scripts/docs/limits.ts", "actions/upload-pages-artifact"];
    expect(build).toContain(weighed);
    expect(build.indexOf(weighed)).toBeLessThan(build.indexOf(sent));
  });

  // Inside an echo, a script that fails counts as a success.
  it("assigns the fingerprints on a line of their own before they are written", () => {
    expect(build).toMatch(/^ +expected=\$\(node scripts\/docs\/check-live\.ts --note\)$/m);
    expect(text).not.toMatch(/echo .*\$\(node/);
    expect(jobOf("live")).toMatch(/- run: node scripts\/docs\/check-live\.ts\n +env:\n +EXPECTED:/);
  });

  it("restores what is kept in node_modules after npm ci, which empties it", () => {
    for (const name of ["docs.yml", "ci.yml"]) {
      for (const job of workflow(name).split(/^ {2}(?=[\w-]+:$)/m)) {
        const kept = job.indexOf("path: node_modules/.cache");
        if (kept >= 0) expect(kept, name).toBeGreaterThan(job.indexOf("- run: npm ci\n"));
      }
    }
  });
});

describe("guides.yml", () => {
  const text = workflow("guides.yml");

  it("follows every recipe, in a job of its own", () => {
    const [, asked = ""] = /recipe: \[([^\]]*)\]/.exec(text) ?? [];
    expect(asked.split(", ").sort()).toEqual(Object.keys(recipes).sort());
  });

  it("runs when a file changes that its script is made of", () => {
    const made = new Set(["scripts/docs/check-guides.ts"]);
    for (const file of made) {
      const source = readFileSync(join(repo, file), "utf8");
      for (const [, from = ""] of source.matchAll(/^import (?!type )[^;]+ from "(\.[^"]+)";$/gm))
        made.add(posix.join(dirname(file), from));
    }
    expect(made.size).toBeGreaterThan(4);
    const lists = Array.from(text.matchAll(/^ +paths:\n((?: +- ".+"\n)+)/gm), ([, list = ""]) =>
      Array.from(list.matchAll(/"(.+)"/g), ([, path = ""]) => path.replace(/\*\*$/, "")),
    );
    expect(lists).toHaveLength(2);
    for (const list of lists)
      expect([...made].filter((file) => !list.some((path) => file.startsWith(path)))).toEqual([]);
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
