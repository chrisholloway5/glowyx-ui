import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { pagesOf } from "../../packages/ui/e2e/pieces/list.ts";
import { loadLibrary } from "../items/library.ts";
import { onlyPieces } from "../items/only.ts";
import { everyJob, outputsOf, planFor } from "./jobs.ts";
import { type Touched, touched } from "./touched.ts";

const library = await loadLibrary();
const plan = (what: Partial<Touched>) =>
  planFor(library, { pieces: true, site: true, only: [], templates: [], because: [], ...what });
/** Every job but these. The one for whole templates has tests of its own. */
const without = (...jobs: string[]) =>
  everyJob.filter((id) => id !== "templates" && !jobs.includes(id)).sort();

describe("the jobs of a run", () => {
  it("are all of them for every piece, in as many parts as they need", () => {
    const { jobs, only, shards, browserShards, testShards } = plan({ only: "all" });
    expect([...jobs].sort()).toEqual(without());
    expect(only).toBe("all");
    expect(shards).toBeGreaterThan(30);
    expect(browserShards).toBeGreaterThan(8);
    expect(testShards).toBeGreaterThan(1);
  });

  it("are all of them for one piece, each in a part or two", () => {
    const button = plan({ only: ["button"] });
    expect([...button.jobs].sort()).toEqual(without());
    expect(button).toMatchObject({ only: "button", shards: 1, browserShards: 2, testShards: 1 });
  });

  it("are split by the pages of the pieces, not by how many pieces there are", () => {
    const drawn = library.items.filter((item) => pagesOf(item).length > 0).slice(0, 100);
    const pages = drawn.flatMap(pagesOf).length;
    const { shards } = plan({ only: drawn.map(({ id }) => id) });
    expect(shards).toBe(Math.ceil(pages / 60));
  });

  it("draw nothing for shared code, which has tests and no page", () => {
    expect([...plan({ only: ["shade-that-has-no-page"] }).jobs]).not.toContain("pieces");
    const lib = library.items.find(({ kind }) => kind === "lib");
    expect([...plan({ only: [lib?.id ?? ""] }).jobs].sort()).toEqual(without("pieces"));
  });

  it("check no piece for a drawing of the icon set, and the whole library all the same", () => {
    const icon = planFor(library, touched(["packages/ui/icons/alarm.json"], library));
    expect([...icon.jobs].sort()).toEqual(without("pieces", "browser", "server", "react18"));
    expect(icon.only).toBe("none");
  });

  it("are the site's for the site, and for words the ones that always run", () => {
    expect([...plan({ pieces: false }).jobs].sort()).toEqual(
      ["detect", "docs", "docs-browser", "lint", "test"].sort(),
    );
    expect([...plan({ pieces: false, site: false }).jobs].sort()).toEqual([
      ...["detect", "lint", "test"],
    ]);
  });

  it("build a whole template only when something touches it", () => {
    expect([...plan({ templates: ["portfolio"] }).jobs]).toContain("templates");
    expect([...plan({ only: "all" }).jobs]).not.toContain("templates");
  });

  it("say in words what is checked, and why it is everything", () => {
    expect(plan({ only: ["button", "dialog"] }).words).toMatch(
      /^2 of \d+ pieces are checked one by one: .*button/,
    );
    expect(plan({ only: "all", because: ["package.json"] }).words).toMatch(
      /^All \d+ pieces are checked, because of package\.json\.$/,
    );
    expect(plan({}).words).toMatch(/^No piece/);
  });
});

describe("the outputs", () => {
  it("are lines that GitHub reads, with a list that the tests take", () => {
    const templates = ["portfolio", "shop"];
    const lines = outputsOf(plan({ only: ["button", "dialog"], templates })).split("\n");
    const outputs = Object.fromEntries(lines.map((line) => line.split("=")));
    expect(Object.keys(outputs)).toEqual([
      ...["jobs", "only", "shards", "parts", "browser_shards", "browser_parts"],
      ...["test_shards", "test_parts", "templates"],
    ]);
    expect(JSON.parse(outputs.templates)).toEqual(templates);
    expect(JSON.parse(outputs.jobs)).toContain("pieces");
    expect(JSON.parse(outputs.browser_parts)).toEqual([1, 2]);
    expect([...(onlyPieces(outputs.only) ?? [])].sort()).toEqual(["button", "dialog"]);
  });

  it("are everything when no commit is given", () => {
    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      [join(import.meta.dirname, "jobs.ts"), ""],
      { encoding: "utf8", env: { ...process.env, GITHUB_STEP_SUMMARY: "" } },
    );
    expect({ status, stderr }).toEqual({
      status: 0,
      stderr: expect.stringMatching(/^All \d+ pieces are checked\.\n$/),
    });
    expect(stdout).toContain("\nonly=all\n");
    const [, jobs = "[]"] = /^jobs=(.*)$/m.exec(stdout) ?? [];
    const ran = (JSON.parse(jobs) as string[]).filter((id) => id !== "templates");
    expect(ran.sort()).toEqual(without());
  });
});
