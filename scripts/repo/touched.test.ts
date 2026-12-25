import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { describe, expect, it } from "vitest";
import { readModule } from "../items/modules.ts";
import { isOfTheSite, isWords, SHARED, touched } from "./touched.ts";

const repo = join(import.meta.dirname, "..", "..");
const files = execFileSync("git", ["ls-files", "-z"], {
  cwd: repo,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
})
  .split("\0")
  .filter(Boolean);

describe("what a pull request touches", () => {
  const all = { pieces: true, site: true };
  const site = ["apps/docs/src/app/page.tsx", "scripts/docs/build.ts"];
  const words = ["wiki/Home.md", "docs/releasing.md", "SECURITY.md"];

  it("is the site, or only words, when every file is", () => {
    expect(touched(words)).toEqual({ pieces: false, site: false });
    expect(touched(site)).toEqual({ pieces: false, site: true });
    expect(touched([...words, ...site])).toEqual({ pieces: false, site: true });
    expect(touched([...words, ...site, "packages/ui/src/index.ts"])).toEqual(all);
  });

  it.each([
    "apps/docs/src/examples/button-basic.tsx",
    "apps/docs/src/content/items/button.ts",
    // The browser tests run the example of both READMEs.
    "README.md",
    "package-lock.json",
    ".github/workflows/ci.yml",
    "scripts/repo/touched.ts",
  ])("is everything when it is %s", (path) => {
    expect(touched([path])).toEqual(all);
  });

  it("is everything when nobody knows", () => {
    expect(touched([])).toEqual(all);
  });

  it("names nothing that is gone", () => {
    for (const place of SHARED)
      expect(
        files.some((file) => file.startsWith(place)),
        place,
      ).toBe(true);
  });
});

/** What a job leaves unseen that it would have read. */
describe("the jobs that are left out", () => {
  const isFile = (file: string) =>
    existsSync(join(repo, file)) && statSync(join(repo, file)).isFile();

  /** The file that a relative import leads to. A package's name leads to none. */
  const target = (from: string, name: string) => {
    if (!name.startsWith(".")) return undefined;
    const path = posix.normalize(posix.join(dirname(from), name));
    const ends = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];
    return ends.map((end) => path + end).find(isFile);
  };

  /** Paths that a text names, also piece by piece, as in join("apps", "docs", "src"). */
  const named = (text: string) =>
    Array.from(text.replace(/["'], ["']/g, "/").matchAll(/["'`]([\w./*@-]+)/g), ([, path = ""]) =>
      path.replace(/^(?:\.\.?\/)+/, "").replace(/\*.*$/, ""),
    );

  /** A line for each of these files, and of those they import, that names what `isUnseen`. */
  function readers(first: RegExp, isUnseen: (path: string) => boolean): string[] {
    const own = files.filter((file) => first.test(file) && /\.(?:tsx?|css)$/.test(file));
    const reached = new Set(own);
    const lines = new Set<string>();
    for (const file of reached) {
      const text = readFileSync(join(repo, file), "utf8");
      const imports = file.endsWith(".css")
        ? []
        : readModule(file, text).imports.flatMap(({ from }) => target(file, from) ?? []);
      for (const path of imports) reached.add(path);
      for (const path of [...imports, ...named(text)]) {
        // A folder above some that are on the list says nothing yet.
        if (!isUnseen(path) || SHARED.some((place) => place.startsWith(path))) continue;
        const folder = `${path.replace(/\/$/, "")}/`;
        if (files.some((each) => each === path || each.startsWith(folder)))
          lines.add(`${file} reads ${path}`);
      }
    }
    expect(own.length).toBeGreaterThan(500);
    return [...lines];
  }

  // The scripts' own tests always run.
  it("read nothing of the site but what is on the list", () => {
    // They load every entry, example, block and table of variants by its folder, so nobody imports those by name.
    const first =
      /^packages\/ui\/|^(?:scripts\/(?:icons|package|registry)|apps\/docs\/src\/(?:content\/items|examples|blocks|variants))\/(?!.*\.test\.tsx?$)/;
    expect(readers(first, (path) => isOfTheSite(path) || isWords(path))).toEqual([]);
  });

  it("read none of the words", () => {
    expect(readers(/^(?:apps|scripts)\/docs\/(?!.*\.test\.tsx?$)/, isWords)).toEqual([]);
  });
});
