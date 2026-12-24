import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PAGE_LIMIT, PLANNED, SITE_LIMIT, siteWeight, weightProblems } from "./weight.ts";

describe("the weight of the site", () => {
  let out: string;

  beforeEach(async () => {
    out = await mkdtemp(join(tmpdir(), "glowyx-weight-"));
  });
  afterEach(() => rm(out, { recursive: true, force: true }));

  async function put(path: string, bytes: number): Promise<void> {
    await mkdir(join(out, path, ".."), { recursive: true });
    await writeFile(join(out, path), "x".repeat(bytes));
  }

  it("counts what each piece brings apart from what the site has once", async () => {
    await put("index.html", 1);
    await put("_next/static/a.js", 20);
    await put("docs/components/index.html", 300);
    await put("docs/components/button/index.html", 4_000);
    await put("docs/components/button/index.txt", 1_000);
    await put("docs/blocks/hero/index.html", 6_000);
    await put("blocks/hero/index.html", 700);
    await put("code/blocks/hero/hero.tsx.html", 80);
    await put("r/hero.json", 9);
    expect(await siteWeight(out)).toEqual({
      total: 12_110,
      shared: 321,
      pieces: new Map([
        ["docs/blocks/hero", 6_000],
        ["docs/components/button", 5_000],
      ]),
    });
  });

  it("finds nothing wrong while the planned number of pieces fits", async () => {
    await put("docs/components/button/index.html", 1_000);
    expect(weightProblems(await siteWeight(out))).toEqual([]);
  });

  it("says how large the site gets when the pieces are too heavy for their number", async () => {
    const heavy = Math.ceil(SITE_LIMIT / PLANNED);
    await put("docs/blocks/hero/index.html", heavy / 2);
    await put("code/blocks/hero/hero.tsx.html", heavy);
    expect(weightProblems(await siteWeight(out))).toEqual([
      expect.stringMatching(/^\d,\d+ pieces .* would make a site of 1,350 MB/),
    ]);
  });

  it("names a page that is too heavy by itself", async () => {
    await put("docs/components/button/index.html", PAGE_LIMIT + 1);
    for (let n = 0; n < 9; n += 1) await put(`docs/components/small-${n}/index.html`, 1);
    expect(weightProblems(await siteWeight(out))).toEqual([
      expect.stringMatching(/^docs\/components\/button weighs \d+ KB/),
    ]);
  });
});
